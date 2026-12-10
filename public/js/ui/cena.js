/*
 * Normaliza Aí - cena: fundo, sprites dos personagens e caixa de diálogo.
 *
 * Arquivos de arte (ver SPRITES.md):
 *   assets/personagens/<id>-<expressao>.png   corpo inteiro, 64 x 96
 *   assets/retratos/<id>-<expressao>.png      retrato do diálogo, 48 x 48
 */
import { h, imagem, anunciar } from './dom.js';
import { t } from '../i18n.js';

export const spritePersonagem = (id, expr = 'neutro') => `assets/personagens/${id}-${expr}.png`;
export const spriteRetrato = (id, expr = 'neutro') => `assets/retratos/${id}-${expr}.png`;

/**
 * criarCena({ historia, fundo, protagonista })
 * Devolve { el, falar(falas) -> Promise, expressao(expr), dizer(texto, expr) }.
 */
export function criarCena({ historia, fundo, protagonista }) {
  const nomeDe = (id) => t(`historias.${historia.id}.personagens.${id}`);
  const expressoesDe = (id) => (historia.personagens[id] && historia.personagens[id].expressoes) || ['neutro'];
  const exprValida = (id, e) => (expressoesDe(id).includes(e) ? e : 'neutro');

  const imgProt = imagem(spritePersonagem(protagonista), nomeDe(protagonista), 'sprite sprite-protagonista');
  const imgNpc = imagem('', '', 'sprite sprite-npc');
  imgNpc.hidden = true;

  const retrato = imagem(spriteRetrato(protagonista), '', 'retrato');
  const nome = h('p', { class: 'dialogo-nome' }, nomeDe(protagonista));
  const texto = h('p', { class: 'dialogo-texto', 'aria-live': 'polite' });
  const btnProximo = h('button', { type: 'button', class: 'btn btn-pequeno', 'data-foco': 'dialogo-proximo' }, t('comum.proximo'));
  const btnPular = h('button', { type: 'button', class: 'btn btn-pequeno btn-fantasma' }, t('comum.pular'));
  const acoes = h('div', { class: 'dialogo-acoes' }, btnPular, btnProximo);
  acoes.hidden = true;

  const caixa = h('div', { class: 'dialogo', role: 'group', 'aria-label': t('fase.conversa') },
    h('div', { class: 'dialogo-retrato' }, retrato),
    h('div', { class: 'dialogo-conteudo' }, nome, texto, acoes));

  const el = h('section', { class: 'cena', 'aria-label': t('fase.conversa') },
    imagem(fundo, '', 'cena-fundo'),
    h('div', { class: 'cena-palco' }, imgProt, imgNpc),
    caixa);

  function mostrar(fala) {
    const quem = fala.quem || protagonista;
    const expr = exprValida(quem, fala.expressao || 'neutro');
    retrato.src = spriteRetrato(quem, expr);
    retrato.alt = nomeDe(quem);
    nome.textContent = nomeDe(quem);
    texto.textContent = fala.texto;
    if (quem === protagonista) {
      imgProt.src = spritePersonagem(quem, expr);
    } else {
      imgNpc.src = spritePersonagem(quem, expr);
      imgNpc.alt = nomeDe(quem);
      imgNpc.hidden = false;
    }
  }

  /** Mostra uma sequência de falas; resolve quando termina ou é pulada. */
  function falar(falas) {
    return new Promise((resolver) => {
      if (!falas || !falas.length) { resolver(); return; }
      let i = 0;
      acoes.hidden = false;
      caixa.classList.add('conversando');
      const fim = () => {
        btnProximo.onclick = null;
        btnPular.onclick = null;
        acoes.hidden = true;
        caixa.classList.remove('conversando');
        resolver();
      };
      const passo = () => {
        if (i >= falas.length) { fim(); return; }
        mostrar(falas[i]);
        btnProximo.textContent = i === falas.length - 1 ? t('comum.continuar') : t('comum.proximo');
        i++;
      };
      btnProximo.onclick = passo;
      btnPular.onclick = fim;
      passo();
      btnProximo.focus({ preventScroll: true });
    });
  }

  /** Muda só a expressão do protagonista. */
  function expressao(expr) {
    imgProt.src = spritePersonagem(protagonista, exprValida(protagonista, expr));
  }

  /** Fala curta do protagonista, fora de uma conversa (ex.: missão, feedback). */
  function dizer(textoFala, expr = 'neutro', anunciarTexto = false) {
    imgNpc.hidden = true;
    mostrar({ quem: protagonista, expressao: expr, texto: textoFala });
    if (anunciarTexto) anunciar(textoFala);
  }

  return { el, falar, expressao, dizer };
}
