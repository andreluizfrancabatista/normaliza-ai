/*
 * Normaliza Aí - preparação de uma fase a partir do arquivo JSON.
 *
 * Módulo PURO. Transforma a tabela "bruta" da fase (que pode ter atributos
 * compostos, multivalorados e grupos repetidos) no universo de atributos
 * atômicos usado pelas etapas de dependências e decomposição.
 */
import { normalizarDF } from './df.js';

/** Valor de exibição de uma célula bruta (composto vira texto, lista vira "a; b"). */
export function textoCelula(valor) {
  if (valor === null || valor === undefined) return '';
  if (Array.isArray(valor)) return valor.join('; ');
  if (typeof valor === 'object') return Object.values(valor).join(', ');
  return String(valor);
}

function produto(listas) {
  return listas.reduce(
    (acc, lista) => acc.flatMap((a) => lista.map((b) => ({ ...a, ...b }))),
    [{}]
  );
}

/** Universo atômico (lista de { id, tipo }) depois de resolver a 1FN. */
export function universoAtomico(fase) {
  const at = fase.atomizacao || {};
  const compostos = new Map((at.compostos || []).map((c) => [c.coluna, c]));
  const multi = new Map((at.multivalorados || []).map((m) => [m.coluna, m]));
  const grupos = at.gruposRepetidos || [];
  const colunasDeGrupo = new Set(grupos.flatMap((g) => g.colunas.flat()));

  const out = [];
  const visto = new Set();
  const add = (a) => { if (!visto.has(a.id)) { visto.add(a.id); out.push({ id: a.id, tipo: a.tipo }); } };
  for (const col of fase.tabela.colunas) {
    if (compostos.has(col.id)) compostos.get(col.id).partes.forEach(add);
    else if (multi.has(col.id)) add(multi.get(col.id).vira);
    else if (colunasDeGrupo.has(col.id)) {
      const g = grupos.find((gr) => gr.colunas.flat().includes(col.id));
      g.viram.forEach(add);
    } else add(col);
  }
  return out;
}

/** Linhas atômicas (uma linha por combinação de valores multivalorados/grupos). */
export function linhasAtomicas(fase) {
  const at = fase.atomizacao || {};
  const compostos = at.compostos || [];
  const multi = at.multivalorados || [];
  const grupos = at.gruposRepetidos || [];
  const especiais = new Set([
    ...compostos.map((c) => c.coluna),
    ...multi.map((m) => m.coluna),
    ...grupos.flatMap((g) => g.colunas.flat())
  ]);

  const out = [];
  for (const bruta of fase.linhas) {
    const base = {};
    for (const col of fase.tabela.colunas) {
      if (!especiais.has(col.id)) base[col.id] = bruta[col.id] ?? null;
    }
    for (const c of compostos) {
      const v = bruta[c.coluna] || {};
      for (const p of c.partes) base[p.id] = v[p.id] ?? null;
    }
    const listas = [];
    for (const m of multi) {
      const vals = Array.isArray(bruta[m.coluna]) ? bruta[m.coluna] : [bruta[m.coluna]];
      listas.push(vals.map((v) => ({ [m.vira.id]: v ?? null })));
    }
    for (const g of grupos) {
      const inst = [];
      for (const tupla of g.colunas) {
        const valores = tupla.map((c) => bruta[c] ?? null);
        if (valores.some((v) => v !== null && v !== '')) {
          const o = {};
          g.viram.forEach((a, j) => { o[a.id] = valores[j]; });
          inst.push(o);
        }
      }
      if (!inst.length) {
        const o = {};
        g.viram.forEach((a) => { o[a.id] = null; });
        inst.push(o);
      }
      listas.push(inst);
    }
    for (const combinacao of produto(listas)) out.push({ ...base, ...combinacao });
  }
  return out;
}

/** Classificação correta de cada coluna bruta na etapa de atomização. */
export function classificacaoEsperada(fase) {
  const at = fase.atomizacao || {};
  const esp = {};
  for (const col of fase.tabela.colunas) esp[col.id] = 'atomico';
  for (const c of at.compostos || []) esp[c.coluna] = 'composto';
  for (const m of at.multivalorados || []) esp[m.coluna] = 'multivalorado';
  for (const g of at.gruposRepetidos || []) for (const c of g.colunas.flat()) esp[c] = 'grupo';
  return esp;
}

/**
 * Fase pronta para o jogo e para o validador:
 *   universo (ids), tipos, dfs normalizadas, linhas atômicas.
 */
export function prepararFase(json) {
  const universo = universoAtomico(json);
  return {
    ...json,
    exigirPreservacao: json.exigirPreservacao !== false,
    universo: universo.map((a) => a.id),
    tipos: Object.fromEntries(universo.map((a) => [a.id, a.tipo])),
    dfs: (json.dependencias || []).map(normalizarDF),
    linhasAtomicas: linhasAtomicas(json)
  };
}
