/*
 * Normaliza Aí - textos da interface (internacionalização).
 *
 * Todos os textos ficam em public/i18n/<idioma>.json. Para adicionar um idioma,
 * crie o arquivo (ex.: en.json) com as mesmas chaves e acrescente o código em
 * IDIOMAS. Os textos das fases ficam dentro de cada arquivo de fase, no bloco
 * "textos": { "pt-BR": {...}, "en": {...} }.
 */
export const IDIOMAS = ['pt-BR'];
export const PADRAO = 'pt-BR';

let dicionario = {};
let idioma = PADRAO;

/** Escolhe o idioma: ?lang=xx na URL, senão o padrão. */
export function idiomaPreferido() {
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q && IDIOMAS.includes(q)) return q;
  } catch (e) { /* ignora */ }
  return PADRAO;
}

export async function carregarIdioma(codigo = PADRAO) {
  const resp = await fetch(`i18n/${codigo}.json`, { cache: 'no-cache' });
  if (!resp.ok) throw new Error(`idioma ${codigo}: HTTP ${resp.status}`);
  dicionario = await resp.json();
  idioma = codigo;
  document.documentElement.lang = codigo;
}

export function idiomaAtual() {
  return idioma;
}

function buscar(chave) {
  return chave.split('.').reduce((o, k) => (o == null ? undefined : o[k]), dicionario);
}

/** Texto da chave, com {parametros} substituídos. Chave ausente aparece entre colchetes. */
export function t(chave, params = {}) {
  const v = buscar(chave);
  if (typeof v !== 'string') return `[${chave}]`;
  return v.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
}

/** Lista de textos (para chaves cujo valor é um array). */
export function tLista(chave) {
  const v = buscar(chave);
  return Array.isArray(v) ? v : [];
}

/** Textos de uma fase no idioma atual (cai para o português se faltar). */
export function textosFase(faseJson) {
  const tx = faseJson.textos || {};
  return tx[idioma] || tx[PADRAO] || {};
}
