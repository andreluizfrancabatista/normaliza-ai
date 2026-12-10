/*
 * Normaliza Aí - utilitários de DOM (sem framework).
 */

/**
 * Cria um elemento. props aceita:
 *   class, text, html (evite), on<Evento>: função, data: {..}, aria-*, demais atributos.
 * Valores null/false em atributos são ignorados; true vira atributo vazio.
 */
export function h(tag, props = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = Array.isArray(v) ? v.filter(Boolean).join(' ') : v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'data') Object.entries(v).forEach(([dk, dv]) => { el.dataset[dk] = dv; });
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked' || k === 'selected' || k === 'disabled') el[k] = Boolean(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  anexar(el, filhos);
  return el;
}

function anexar(el, filhos) {
  for (const f of filhos.flat(Infinity)) {
    if (f === null || f === undefined || f === false) continue;
    el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  }
}

/**
 * Re-renderiza o conteúdo de um contêiner preservando o foco: o elemento
 * focado que tiver data-foco="chave" recebe o foco de volta no novo DOM.
 */
export function renderizar(container, ...filhos) {
  const ativo = document.activeElement;
  const chave = ativo && container.contains(ativo) ? ativo.dataset.foco : null;
  container.replaceChildren();
  anexar(container, filhos);
  if (chave) {
    const novo = container.querySelector(`[data-foco="${CSS.escape(chave)}"]`);
    if (novo) novo.focus({ preventScroll: true });
  }
}

/** Mensagem para leitores de tela (região aria-live). */
export function anunciar(texto) {
  const regiao = document.getElementById('anuncio');
  if (!regiao) return;
  regiao.textContent = '';
  setTimeout(() => { regiao.textContent = texto; }, 30);
}

/** Imagem de arte pixel (sprites, ícones, fundos). */
export function imagem(src, alt = '', classe = '') {
  return h('img', { src, alt, class: ['pixel', classe], draggable: 'false', decoding: 'async' });
}

export function icone(nome, alt = '') {
  return imagem(`assets/icones/${nome}.png`, alt, 'icone');
}
