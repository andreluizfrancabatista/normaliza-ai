/*
 * Normaliza Aí - escolha da pessoa sobre as estatísticas de uso (Umami).
 *
 * O Umami só é carregado depois que a pessoa aceita. A escolha fica no
 * navegador, com data, hora e versão da política de privacidade:
 *   localStorage["normaliza-ai:consentimento-estatisticas"] =
 *     { estatisticas: true|false, em: "2026-12-12T15:00:00.000Z", versao: "1.0" }
 *
 * Quando a política de privacidade mudar, aumente VERSAO_POLITICA (e a versão
 * escrita em public/legal/privacidade.pt-BR.html): a pergunta volta a aparecer.
 */
import { ler, gravar } from './armazenamento.js';

export const VERSAO_POLITICA = '1.0';
const CHAVE = 'consentimento-estatisticas';

/** Escolha válida para a versão atual da política, ou null se ainda não decidiu. */
export function escolha() {
  const c = ler(CHAVE);
  return c && c.versao === VERSAO_POLITICA ? c : null;
}

export function aceitouEstatisticas() {
  const c = escolha();
  return Boolean(c && c.estatisticas);
}

/** O navegador pede para não rastrear (Do Not Track ou Global Privacy Control)? */
export function navegadorPedeNaoRastrear() {
  try {
    return navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true;
  } catch (e) {
    return false;
  }
}

/** Grava a escolha. "umami.disabled" é a chave que o próprio script do Umami respeita. */
export function registrarEscolha(aceita) {
  gravar(CHAVE, { estatisticas: Boolean(aceita), em: new Date().toISOString(), versao: VERSAO_POLITICA });
  try {
    if (aceita) localStorage.removeItem('umami.disabled');
    else localStorage.setItem('umami.disabled', '1');
  } catch (e) { /* sem localStorage: a escolha fica só em memória */ }
}
