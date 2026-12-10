/*
 * Normaliza Aí - progresso do jogador (separado por história).
 *
 * Estrutura salva em localStorage, chave "normaliza-ai:progresso":
 * {
 *   versao: 1,
 *   ultimaHistoria: 'detetive',
 *   historias: {
 *     detetive: {
 *       concluidas: { '01': { tempoMs, tentativas, dicas, forma, em } },
 *       rascunhos:  { '06': { etapa, ..., tempoMs, tentativas, dicas } },
 *       finalizadaEm: '2026-...'   // quando concluiu a fase 10
 *     }
 *   }
 * }
 */
import { ler, gravar, codificar, decodificar } from './armazenamento.js';

const CHAVE = 'progresso';
const VERSAO = 1;

let estado = null;

function vazio() {
  return { versao: VERSAO, ultimaHistoria: null, historias: {} };
}

function valido(obj) {
  return obj && typeof obj === 'object' && obj.versao === VERSAO && obj.historias && typeof obj.historias === 'object';
}

export function carregar() {
  const salvo = ler(CHAVE);
  estado = valido(salvo) ? salvo : vazio();
  return estado;
}

function salvar() {
  gravar(CHAVE, estado);
}

function historia(id) {
  if (!estado.historias[id]) estado.historias[id] = { concluidas: {}, rascunhos: {} };
  const h = estado.historias[id];
  h.concluidas = h.concluidas || {};
  h.rascunhos = h.rascunhos || {};
  return h;
}

export function ultimaHistoria() {
  return estado.ultimaHistoria;
}

export function definirUltimaHistoria(id) {
  estado.ultimaHistoria = id;
  salvar();
}

export function concluidas(id) {
  return historia(id).concluidas;
}

export function estaConcluida(id, n) {
  return Boolean(historia(id).concluidas[n]);
}

/**
 * Regras de desbloqueio: fases normais em sequência; a fase bônus só depois
 * de concluir todas as fases normais.
 */
export function desbloqueada(id, n, listaFases, bonus = []) {
  const feitas = historia(id).concluidas;
  const normais = listaFases.filter((x) => !bonus.includes(x));
  if (bonus.includes(n)) return normais.every((x) => feitas[x]);
  const i = normais.indexOf(n);
  return i <= 0 || Boolean(feitas[normais[i - 1]]);
}

export function rascunho(id, n) {
  return historia(id).rascunhos[n] || null;
}

export function salvarRascunho(id, n, dados) {
  historia(id).rascunhos[n] = dados;
  salvar();
}

export function descartarRascunho(id, n) {
  delete historia(id).rascunhos[n];
  salvar();
}

export function concluir(id, n, resumo) {
  const h = historia(id);
  h.concluidas[n] = { ...resumo, em: new Date().toISOString() };
  delete h.rascunhos[n];
  salvar();
}

export function marcarHistoriaFinalizada(id) {
  const h = historia(id);
  if (h.finalizadaEm) return false;
  h.finalizadaEm = new Date().toISOString();
  salvar();
  return true;
}

export function totais(id) {
  const lista = Object.values(historia(id).concluidas);
  return {
    tempoMs: lista.reduce((s, x) => s + (x.tempoMs || 0), 0),
    tentativas: lista.reduce((s, x) => s + (x.tentativas || 0), 0),
    dicas: lista.reduce((s, x) => s + (x.dicas || 0), 0)
  };
}

export function reiniciar(id = null) {
  if (id) delete estado.historias[id];
  else estado = vazio();
  salvar();
}

export function exportarCodigo() {
  return codificar(estado);
}

/** Substitui o progresso pelo do código. Lança erro se o código for inválido. */
export function importarCodigo(codigo) {
  const obj = decodificar(codigo);
  if (!valido(obj)) throw new Error('conteudo');
  estado = obj;
  salvar();
}
