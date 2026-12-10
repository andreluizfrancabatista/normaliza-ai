/*
 * Normaliza Aí - propriedades de uma decomposição.
 *
 * Módulo PURO.
 *  - juncaoSemPerda: teste do chase (tableau);
 *  - dependenciasPerdidas: algoritmo de preservação de DFs;
 *  - juntarAmostra: refaz a junção natural com as linhas de exemplo, para
 *    mostrar ao aluno as linhas "fantasma" de uma junção com perda.
 */
import { canon, fecho, contido, dividir } from './df.js';

/**
 * Teste do chase. universo: lista de atributos; tabelas: lista de listas de
 * atributos; dfs: DFs do universo. Devolve true se a junção natural das
 * projeções sempre reconstrói a tabela original.
 */
export function juncaoSemPerda(universo, tabelas, dfs) {
  const cols = canon(universo);
  // tableau: uma linha por tabela; 'a' = símbolo distinto, 'b<i>' = não distinto
  const t = tabelas.map((R, i) => {
    const s = new Set(R);
    const linha = {};
    for (const c of cols) linha[c] = s.has(c) ? 'a' : `b${i}`;
    return linha;
  });
  const simples = dividir(dfs);
  const temLinhaCompleta = () => t.some((l) => cols.every((c) => l[c] === 'a'));

  let mudou = true;
  while (mudou && !temLinhaCompleta()) {
    mudou = false;
    for (const { de, para } of simples) {
      const A = para[0];
      for (let i = 0; i < t.length; i++) {
        for (let j = i + 1; j < t.length; j++) {
          if (!de.every((c) => t[i][c] === t[j][c])) continue;
          const vi = t[i][A];
          const vj = t[j][A];
          if (vi === vj) continue;
          // iguala os símbolos: prefere o distinto 'a'; senão, o menor
          const alvo = vi === 'a' || vj === 'a' ? 'a' : (vi < vj ? vi : vj);
          const velho = alvo === vi ? vj : vi;
          for (const l of t) if (l[A] === velho) l[A] = alvo;
          mudou = true;
        }
      }
    }
  }
  return temLinhaCompleta();
}

/**
 * DFs de F que NÃO são garantidas pelas projeções de F nas tabelas.
 * Para cada X -> Y, cresce Z a partir de X usando só uma tabela por vez:
 *   Z := Z ∪ ((Z ∩ R)+ ∩ R)
 * Se no final Y não estiver em Z, a dependência se perdeu.
 */
export function dependenciasPerdidas(dfs, tabelas) {
  const perdidas = [];
  for (const df of dfs) {
    const Z = new Set(df.de);
    let mudou = true;
    while (mudou) {
      mudou = false;
      for (const R of tabelas) {
        const base = R.filter((a) => Z.has(a));
        const f = fecho(base, dfs);
        for (const a of R) {
          if (f.has(a) && !Z.has(a)) { Z.add(a); mudou = true; }
        }
      }
    }
    if (!contido(df.para, Z)) perdidas.push(df);
  }
  return perdidas;
}

function chaveLinha(linha, attrs) {
  return JSON.stringify(attrs.map((a) => (linha[a] === undefined ? null : linha[a])));
}

function projetarLinhas(linhas, attrs) {
  const vistos = new Map();
  for (const l of linhas) {
    const k = chaveLinha(l, attrs);
    if (!vistos.has(k)) {
      const p = {};
      for (const a of attrs) p[a] = l[a] === undefined ? null : l[a];
      vistos.set(k, p);
    }
  }
  return [...vistos.values()];
}

/**
 * Projeta as linhas de exemplo em cada tabela e refaz a junção natural.
 * Devolve { original, reconstruidas, extras } (contagens de linhas distintas).
 * Se extras > 0, a junção criou linhas que não existiam.
 */
export function juntarAmostra(linhas, universo, tabelas) {
  const cols = canon(universo);
  const original = projetarLinhas(linhas, cols);
  if (!tabelas.length) return { original: original.length, reconstruidas: 0, extras: 0 };
  let atual = projetarLinhas(linhas, tabelas[0]);
  let attrsAtual = [...tabelas[0]];
  for (const R of tabelas.slice(1)) {
    const proj = projetarLinhas(linhas, R);
    const comuns = R.filter((a) => attrsAtual.includes(a));
    const novo = [];
    for (const x of atual) {
      for (const y of proj) {
        if (comuns.every((c) => x[c] === y[c])) novo.push({ ...x, ...y });
      }
    }
    attrsAtual = [...new Set([...attrsAtual, ...R])];
    atual = projetarLinhas(novo, attrsAtual);
  }
  const reconstruidas = projetarLinhas(atual, cols);
  const conjOriginal = new Set(original.map((l) => chaveLinha(l, cols)));
  const extras = reconstruidas.filter((l) => !conjOriginal.has(chaveLinha(l, cols))).length;
  return { original: original.length, reconstruidas: reconstruidas.length, extras };
}
