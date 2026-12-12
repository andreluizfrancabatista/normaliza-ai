/*
 * Normaliza Aí - aviso de estatísticas (aparece uma vez, até a pessoa escolher).
 * Não bloqueia o jogo: dá para jogar sem responder. Enquanto não houver "aceito",
 * o Umami não é carregado.
 */
import { h } from './dom.js';
import { t } from '../i18n.js';
import { registrarEscolha } from '../consentimento.js';
import { registrar } from '../eventos/eventos.js';

export const URL_PRIVACIDADE = 'legal/privacidade.pt-BR.html';
export const URL_TERMOS = 'legal/termos.pt-BR.html';

export function mostrarAvisoPrivacidade({ aoAceitar }) {
  if (document.querySelector('.aviso-privacidade')) return;
  const fechar = () => { caixa.remove(); document.body.classList.remove('com-aviso-privacidade'); };
  const caixa = h('section', { class: 'aviso-privacidade', role: 'region', 'aria-label': t('privacidade.avisoTitulo') },
    h('p', {}, h('strong', {}, t('privacidade.avisoTitulo')), ' ', t('privacidade.avisoTexto'), ' ',
      h('a', { href: URL_PRIVACIDADE, target: '_blank', rel: 'noopener' }, t('privacidade.saibaMais'))),
    h('div', { class: 'acoes' },
      h('button', {
        type: 'button', class: 'btn btn-fantasma',
        onClick: () => { registrarEscolha(false); registrar('estatisticas_escolha', { aceitou: false }); fechar(); }
      }, t('privacidade.recusar')),
      h('button', {
        type: 'button', class: 'btn btn-primario',
        onClick: () => { registrarEscolha(true); registrar('estatisticas_escolha', { aceitou: true }); fechar(); aoAceitar(); }
      }, t('privacidade.aceitar'))));
  document.body.append(caixa);
  // espaço no fim da página para o aviso não cobrir botões do jogo
  document.body.classList.add('com-aviso-privacidade');
}
