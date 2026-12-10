/*
 * Normaliza Aí - arrastar e soltar com Pointer Events (mouse, caneta e toque).
 *
 * Alternativas sem arrastar (acessibilidade) ficam em cada tela: clicar no
 * item para selecioná-lo e depois clicar/Enter no destino.
 *
 * Uso:
 *   arrastavel(el, { dados, aoSoltar(dados, alvo) })
 *   Destinos: qualquer elemento com data-alvo="identificador".
 */
const LIMIAR = 6; // pixels de movimento antes de virar arraste

let suprimirClique = false;
document.addEventListener('click', (e) => {
  if (suprimirClique) { e.stopPropagation(); e.preventDefault(); suprimirClique = false; }
}, true);

export function arrastavel(el, { dados, aoSoltar }) {
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const inicioX = e.clientX;
    const inicioY = e.clientY;
    let fantasma = null;
    let alvoAtual = null;

    const marcarAlvo = (novo) => {
      if (alvoAtual === novo) return;
      if (alvoAtual) alvoAtual.classList.remove('alvo-ativo');
      alvoAtual = novo;
      if (alvoAtual) alvoAtual.classList.add('alvo-ativo');
    };

    const mover = (ev) => {
      const dx = ev.clientX - inicioX;
      const dy = ev.clientY - inicioY;
      if (!fantasma) {
        if (Math.hypot(dx, dy) < LIMIAR) return;
        fantasma = el.cloneNode(true);
        fantasma.classList.add('fantasma');
        fantasma.removeAttribute('id');
        fantasma.setAttribute('aria-hidden', 'true');
        document.body.appendChild(fantasma);
        document.body.classList.add('arrastando');
        try { el.setPointerCapture(ev.pointerId); } catch (err) { /* ignora */ }
      }
      fantasma.style.left = `${ev.clientX}px`;
      fantasma.style.top = `${ev.clientY}px`;
      fantasma.hidden = true;
      const sob = document.elementFromPoint(ev.clientX, ev.clientY);
      fantasma.hidden = false;
      marcarAlvo(sob ? sob.closest('[data-alvo]') : null);
      ev.preventDefault();
    };

    const fim = () => {
      el.removeEventListener('pointermove', mover);
      el.removeEventListener('pointerup', fim);
      el.removeEventListener('pointercancel', cancelar);
      if (fantasma) {
        fantasma.remove();
        document.body.classList.remove('arrastando');
        suprimirClique = true;
        setTimeout(() => { suprimirClique = false; }, 0);
        const alvo = alvoAtual;
        marcarAlvo(null);
        if (alvo) aoSoltar(dados, alvo.dataset.alvo);
      }
    };
    const cancelar = () => { marcarAlvo(null); if (fantasma) fantasma.remove(); fantasma = null; fim(); };

    el.addEventListener('pointermove', mover);
    el.addEventListener('pointerup', fim);
    el.addEventListener('pointercancel', cancelar);
  });
}
