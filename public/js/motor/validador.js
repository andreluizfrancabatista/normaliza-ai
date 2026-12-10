/*
 * Normaliza Aí - validador das etapas de uma fase.
 *
 * Módulo PURO. Recebe a fase preparada (prepararFase) e a resposta do jogador,
 * e devolve { ok, erros: [{ tipo, params }] , ... }. O texto de cada erro fica
 * no arquivo de idioma, na chave "erros.<tipo>"; aqui só há dados.
 *
 * Tipos de erro (também enviados à camada de eventos e ao Umami):
 *   anomalia_tipo, anomalia_faltando, anomalia_sobrando,
 *   fn1_composto_faltando, fn1_multivalorado_faltando, fn1_grupo_faltando, fn1_marcacao_errada,
 *   df_nenhuma, df_vazia, df_trivial, df_falsa, df_falsa_dados, df_faltando,
 *   nenhuma_tabela, nome_invalido, nome_repetido, tabela_vazia, atributo_faltando,
 *   pk_ausente, pk_nao_identifica, pk_nao_minima, tabela_contida,
 *   fn2_parcial, fn3_transitiva, fnbc,
 *   juncao_com_perda, dependencia_perdida, fk_invalida, fk_ausente
 */
import {
  canon, contido, mesmoConjunto, implica, trivial, coberturaMinima,
  dividir, superchave, textoDF
} from './df.js';
import { violacaoParaAlvo, formaNormal, nivel, FORMAS } from './formas-normais.js';
import { juncaoSemPerda, dependenciasPerdidas, juntarAmostra } from './decomposicao.js';
import { classificacaoEsperada } from './fase.js';

const erro = (tipo, params = {}) => ({ tipo, params });
const resultado = (erros, extra = {}) => ({ ok: erros.length === 0, erros, ...extra });

/* ---------------------------------------------------------------- anomalias */

function chavesSelecao(selecao, tipo) {
  return new Set((selecao || []).map((s) => {
    if (tipo === 'celulas') return `${s[0]}:${s[1]}`;
    return String(s);
  }));
}

/**
 * pergunta: { id, tipo: 'insercao'|'atualizacao'|'exclusao', selecao: 'celulas'|'linhas'|'colunas', esperado }
 * resposta: { tipo, selecao } (selecao no mesmo formato de 'esperado')
 */
export function validarAnomalia(pergunta, resposta) {
  const erros = [];
  const esp = chavesSelecao(pergunta.esperado, pergunta.selecao);
  const dada = chavesSelecao(resposta.selecao, pergunta.selecao);
  const faltando = [...esp].filter((k) => !dada.has(k)).length;
  const sobrando = [...dada].filter((k) => !esp.has(k)).length;
  if (faltando) erros.push(erro('anomalia_faltando', { n: faltando }));
  if (sobrando) erros.push(erro('anomalia_sobrando', { n: sobrando }));
  if (resposta.tipo !== pergunta.tipo) erros.push(erro('anomalia_tipo', {}));
  return resultado(erros);
}

/* --------------------------------------------------------------- atomização */

/** classificacao: { coluna: 'atomico' | 'composto' | 'multivalorado' | 'grupo' } */
export function validarAtomizacao(fase, classificacao) {
  const esp = classificacaoEsperada(fase);
  const erros = [];
  const faltas = new Set();
  for (const [col, certo] of Object.entries(esp)) {
    const dado = classificacao[col] || 'atomico';
    if (dado === certo) continue;
    if (dado !== 'atomico') {
      erros.push(erro('fn1_marcacao_errada', { coluna: col, marcado: dado }));
    } else {
      faltas.add(certo);
    }
  }
  if (faltas.has('composto')) erros.push(erro('fn1_composto_faltando'));
  if (faltas.has('multivalorado')) erros.push(erro('fn1_multivalorado_faltando'));
  if (faltas.has('grupo')) erros.push(erro('fn1_grupo_faltando'));
  return resultado(erros);
}

/* ------------------------------------------------------------ dependências */

/** Procura duas linhas que contradizem a DF (mesmo lado esquerdo, direito diferente). */
export function contraexemplo(linhas, df) {
  for (let i = 0; i < linhas.length; i++) {
    for (let j = i + 1; j < linhas.length; j++) {
      const a = linhas[i];
      const b = linhas[j];
      if (!df.de.every((x) => a[x] === b[x])) continue;
      const atributo = df.para.find((y) => a[y] !== b[y]);
      if (atributo) return { linha1: i + 1, linha2: j + 1, atributo };
    }
  }
  return null;
}

/**
 * dfsJogador: [{ de, para }]. Aceita qualquer conjunto equivalente ao da fase
 * (compara fechos, não a lista literal).
 */
export function validarDependencias(fase, dfsJogador) {
  const F = fase.dfs;
  const G = (dfsJogador || []).map((d) => ({ de: canon(d.de || []), para: canon(d.para || []) }));
  if (!G.length) return resultado([erro('df_nenhuma')]);

  const erros = [];
  for (const d of G) {
    if (!d.de.length || !d.para.length) { erros.push(erro('df_vazia')); continue; }
    if (trivial(d)) { erros.push(erro('df_trivial', { df: textoDF(d) })); continue; }
    // separa o lado direito para apontar exatamente o atributo que não vale
    for (const s of dividir([d])) {
      if (implica(F, s)) continue;
      const ce = contraexemplo(fase.linhasAtomicas || [], s);
      erros.push(ce
        ? erro('df_falsa_dados', { df: textoDF(s), ...ce, de: s.de.join(', ') })
        : erro('df_falsa', { df: textoDF(s) }));
    }
  }
  if (erros.length) return resultado(erros);

  for (const df of coberturaMinima(F)) {
    for (const s of dividir([df])) {
      if (!implica(G, s)) return resultado([erro('df_faltando', { atributo: s.para[0] })]);
    }
  }
  return resultado([]);
}

/* ------------------------------------------------------------- decomposição */

const NOME_VALIDO = /^[a-z_][a-z0-9_]*$/;

/** Agrupa as FKs marcadas por atributo em FKs por tabela de destino. */
export function normalizarDecomposicao(decomp, ordem = []) {
  // ordena os atributos como no universo da fase (fica mais legível no SQL)
  const pos = (a) => { const i = ordem.indexOf(a); return i < 0 ? ordem.length : i; };
  const ord = (xs) => canon(xs).sort((a, b) => pos(a) - pos(b) || (a < b ? -1 : 1));
  const tabelas = (decomp.tabelas || []).map((t) => {
    const atributos = ord(t.atributos || []);
    const pk = ord((t.pk || []).filter((a) => atributos.includes(a)));
    const porRef = new Map();
    for (const fk of t.fks || []) {
      if (!porRef.has(fk.referencia)) porRef.set(fk.referencia, []);
      porRef.get(fk.referencia).push(...fk.atributos);
    }
    const fks = [...porRef.entries()].map(([referencia, attrs]) => ({ referencia, atributos: ord(attrs) }));
    return { nome: (t.nome || '').trim(), atributos, pk, fks };
  });
  return { tabelas };
}

/**
 * decomp: { tabelas: [{ nome, atributos, pk, fks: [{ atributos, referencia }] }] }
 * Verifica, nesta ordem (para mostrar primeiro o erro mais básico):
 *   estrutura e nomes -> cobertura dos atributos -> chaves primárias ->
 *   tabelas redundantes -> forma normal -> junção sem perda ->
 *   preservação de DFs -> chaves estrangeiras.
 */
export function validarDecomposicao(fase, decompBruta) {
  const { tabelas } = normalizarDecomposicao(decompBruta, fase.universo);
  const F = fase.dfs;
  const U = fase.universo;
  const alvo = fase.formaAlvo || '3FN';

  // 1. estrutura
  if (!tabelas.length) return resultado([erro('nenhuma_tabela')]);
  let erros = [];
  const nomes = new Set();
  for (const t of tabelas) {
    if (!NOME_VALIDO.test(t.nome)) erros.push(erro('nome_invalido', { tabela: t.nome || '?' }));
    else if (nomes.has(t.nome)) erros.push(erro('nome_repetido', { tabela: t.nome }));
    nomes.add(t.nome);
    if (!t.atributos.length) erros.push(erro('tabela_vazia', { tabela: t.nome }));
  }
  if (erros.length) return resultado(erros);

  // 2. cobertura: todo atributo em alguma tabela
  const usados = new Set(tabelas.flatMap((t) => t.atributos));
  erros = U.filter((a) => !usados.has(a)).map((a) => erro('atributo_faltando', { atributo: a }));
  if (erros.length) return resultado(erros);

  // 3. chaves primárias
  for (const t of tabelas) {
    if (!t.pk.length) erros.push(erro('pk_ausente', { tabela: t.nome }));
    else if (!superchave(t.pk, t.atributos, F)) erros.push(erro('pk_nao_identifica', { tabela: t.nome }));
    else if (t.pk.some((a) => superchave(t.pk.filter((x) => x !== a), t.atributos, F))) {
      erros.push(erro('pk_nao_minima', { tabela: t.nome }));
    }
  }
  if (erros.length) return resultado(erros);

  // 4. tabela inteiramente contida em outra
  for (const t of tabelas) {
    const outra = tabelas.find((o) => o !== t && contido(t.atributos, o.atributos));
    if (outra) { erros.push(erro('tabela_contida', { tabela: t.nome, outra: outra.nome })); break; }
  }
  if (erros.length) return resultado(erros);

  // 5. forma normal de cada tabela
  for (const t of tabelas) {
    const v = violacaoParaAlvo(t.atributos, F, alvo);
    if (v) erros.push(erro(v.tipo, { tabela: t.nome, atributo: v.atributo }));
  }
  if (erros.length) return resultado(erros);

  // 6. junção sem perda
  const listas = tabelas.map((t) => t.atributos);
  if (!juncaoSemPerda(U, listas, F)) {
    const amostra = juntarAmostra(fase.linhasAtomicas || [], U, listas);
    return resultado([erro('juncao_com_perda', amostra)]);
  }

  // 7. preservação de dependências
  if (fase.exigirPreservacao) {
    const perdidas = dependenciasPerdidas(coberturaMinima(F), listas);
    if (perdidas.length) {
      return resultado(perdidas.map((d) => erro('dependencia_perdida', { df: textoDF(d) })));
    }
  }

  // 8. chaves estrangeiras
  const porNome = new Map(tabelas.map((t) => [t.nome, t]));
  for (const t of tabelas) {
    for (const fk of t.fks) {
      const alvoT = porNome.get(fk.referencia);
      if (!alvoT || alvoT === t || !mesmoConjunto(fk.atributos, alvoT.pk) || !contido(fk.atributos, t.atributos)) {
        erros.push(erro('fk_invalida', { tabela: t.nome, referencia: fk.referencia }));
      }
    }
  }
  if (erros.length) return resultado(erros);
  const temFK = (de, para) => de.fks.some((fk) => fk.referencia === para.nome);
  for (const t of tabelas) {
    for (const u of tabelas) {
      if (t === u || !contido(u.pk, t.atributos)) continue;
      if (mesmoConjunto(t.pk, u.pk)) {
        // mesma chave nas duas: basta uma FK em qualquer sentido
        if (!temFK(t, u) && !temFK(u, t) && t.nome < u.nome) {
          erros.push(erro('fk_ausente', { tabela: t.nome, referencia: u.nome }));
        }
      } else if (!temFK(t, u)) {
        erros.push(erro('fk_ausente', { tabela: t.nome, referencia: u.nome }));
      }
    }
  }
  if (erros.length) return resultado(erros);

  // sucesso: forma normal alcançada (a menor entre as tabelas)
  const formas = tabelas.map((t) => formaNormal(t.atributos, F));
  const alcancada = FORMAS[Math.min(...formas.map(nivel))];
  return resultado([], { formaAlcancada: alcancada, tabelas });
}
