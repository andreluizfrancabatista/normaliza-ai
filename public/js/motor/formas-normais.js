/*
 * Normaliza Aí - testes de formas normais (2FN, 3FN e FNBC) de uma tabela.
 *
 * Módulo PURO. A 1FN é tratada antes, na etapa de atomização: depois dela,
 * todos os atributos do universo são atômicos, então qualquer tabela formada
 * por eles está na 1FN.
 *
 * Definições usadas (com F = DFs do universo, R = atributos da tabela):
 *  - atributo primo: pertence a alguma chave candidata de R;
 *  - 2FN: nenhum atributo não primo depende de parte própria de uma chave;
 *  - 3FN: para toda X -> A não trivial em R, X é superchave ou A é primo;
 *  - FNBC: para toda X -> A não trivial em R, X é superchave.
 */
import { canon, fecho, contido, subconjuntos, chavesCandidatas } from './df.js';

export const FORMAS = ['1FN', '2FN', '3FN', 'FNBC'];

/** Posição da forma normal na escala (1FN = 0 ... FNBC = 3). */
export function nivel(forma) {
  return FORMAS.indexOf(forma);
}

/**
 * Analisa uma tabela. Devolve:
 *  { chaves, primos, forma, violacoes: { fn2: [...], fn3: [...], fnbc: [...] } }
 * Cada violação: { atributo, determinante, chave? }.
 * As violações vêm em ordem crescente de tamanho do determinante.
 */
export function analisarTabela(R, dfs) {
  const attrs = canon(R);
  const chaves = chavesCandidatas(attrs, dfs);
  const primos = new Set(chaves.flat());
  const violacoes = { fn2: [], fn3: [], fnbc: [] };

  for (const X of subconjuntos(attrs)) {
    const f = fecho(X, dfs);
    const ehSuperchave = contido(attrs, f);
    if (ehSuperchave) continue;
    for (const A of attrs) {
      if (X.includes(A) || !f.has(A)) continue;
      violacoes.fnbc.push({ atributo: A, determinante: X });
      if (!primos.has(A)) {
        violacoes.fn3.push({ atributo: A, determinante: X });
        const chave = chaves.find((k) => X.length < k.length && contido(X, k));
        if (chave) violacoes.fn2.push({ atributo: A, determinante: X, chave });
      }
    }
  }

  let forma = 'FNBC';
  if (violacoes.fnbc.length) forma = '3FN';
  if (violacoes.fn3.length) forma = '2FN';
  if (violacoes.fn2.length) forma = '1FN';
  return { chaves, primos: [...primos].sort(), forma, violacoes };
}

/** Forma normal mais alta em que a tabela está. */
export function formaNormal(R, dfs) {
  return analisarTabela(R, dfs).forma;
}

/**
 * Primeira violação que impede a tabela de estar na forma alvo, ou null.
 * Devolve { tipo: 'fn2_parcial' | 'fn3_transitiva' | 'fnbc', atributo, determinante }.
 * Mostra sempre a violação "mais básica" (uma dependência parcial antes de
 * uma transitiva), porque é a que o aluno deve corrigir primeiro.
 */
export function violacaoParaAlvo(R, dfs, alvo) {
  const a = analisarTabela(R, dfs);
  const n = nivel(alvo);
  if (n >= 1 && a.violacoes.fn2.length) return { tipo: 'fn2_parcial', ...a.violacoes.fn2[0] };
  if (n >= 2 && a.violacoes.fn3.length) return { tipo: 'fn3_transitiva', ...a.violacoes.fn3[0] };
  if (n >= 3 && a.violacoes.fnbc.length) return { tipo: 'fnbc', ...a.violacoes.fnbc[0] };
  return null;
}
