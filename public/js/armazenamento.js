/*
 * Normaliza Aí - armazenamento no navegador.
 *
 * Usa o localStorage quando disponível. Se ele falhar (modo privado de alguns
 * navegadores, cota cheia, bloqueio de cookies), continua funcionando em
 * memória: o jogo roda, mas o progresso some ao fechar a aba.
 */
const PREFIXO = 'normaliza-ai:';
const memoria = new Map();

function testar() {
  try {
    const k = PREFIXO + '__teste';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return true;
  } catch (e) {
    return false;
  }
}

let persistente = testar();
let somenteMemoria = false;

/** No modo de teste nada é gravado no navegador. */
export function usarSomenteMemoria() {
  somenteMemoria = true;
}

export function ehPersistente() {
  return persistente && !somenteMemoria;
}

export function ler(chave, padrao = null) {
  const k = PREFIXO + chave;
  if (ehPersistente()) {
    try {
      const v = localStorage.getItem(k);
      if (v !== null) return JSON.parse(v);
    } catch (e) { /* cai para a memória */ }
  }
  return memoria.has(k) ? structuredClone(memoria.get(k)) : padrao;
}

export function gravar(chave, valor) {
  const k = PREFIXO + chave;
  memoria.set(k, structuredClone(valor));
  if (!ehPersistente()) return;
  try {
    localStorage.setItem(k, JSON.stringify(valor));
  } catch (e) {
    persistente = false; // cota cheia ou bloqueio: segue em memória
  }
}

export function remover(chave) {
  const k = PREFIXO + chave;
  memoria.delete(k);
  if (!ehPersistente()) return;
  try { localStorage.removeItem(k); } catch (e) { /* ignora */ }
}

/* ---------------------------------------------- direitos do titular */

/** Todos os dados do jogo guardados neste navegador (para a pessoa baixar). */
export function todosOsDados() {
  const out = {};
  for (const [k, v] of memoria) out[k] = v;
  if (ehPersistente()) {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.startsWith(PREFIXO) || k === 'umami.disabled')) {
          const v = localStorage.getItem(k);
          try { out[k] = JSON.parse(v); } catch (e) { out[k] = v; }
        }
      }
    } catch (e) { /* ignora */ }
  }
  return out;
}

/** Apaga todos os dados do jogo deste navegador (progresso, rascunhos, eventos e escolhas). */
export function apagarTudo() {
  memoria.clear();
  try {
    const chaves = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith(PREFIXO) || k === 'umami.disabled')) chaves.push(k);
    }
    chaves.forEach((k) => localStorage.removeItem(k));
  } catch (e) { /* ignora */ }
}

/* ---------------------------------------------- código de exportação */

function base64(texto) {
  const bytes = new TextEncoder().encode(texto);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function deBase64(b64) {
  const s = b64.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(s + '='.repeat((4 - (s.length % 4)) % 4));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Soma de verificação simples (FNV-1a de 32 bits), para detectar código cortado. */
function verificacao(texto) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

/** Objeto -> código de texto "NA1.<dados>.<verificação>". */
export function codificar(obj) {
  const dados = base64(JSON.stringify(obj));
  return `NA1.${dados}.${verificacao(dados)}`;
}

/** Código -> objeto. Lança erro se o código estiver inválido ou incompleto. */
export function decodificar(codigo) {
  const partes = String(codigo || '').trim().replace(/\s+/g, '').split('.');
  if (partes.length !== 3 || partes[0] !== 'NA1') throw new Error('formato');
  if (verificacao(partes[1]) !== partes[2]) throw new Error('verificacao');
  return JSON.parse(deBase64(partes[1]));
}
