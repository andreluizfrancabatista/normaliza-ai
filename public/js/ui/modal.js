/*
 * Normaliza Aí - janelas modais com <dialog> (foco preso e Esc nativos).
 */
import { h } from './dom.js';
import { t } from '../i18n.js';

/**
 * abrirModal({ titulo, conteudo: Node|Node[], acoes: [{ texto, classe, aoClicar, fecha }] })
 * Devolve o elemento dialog. "fecha: false" mantém a janela aberta após o clique.
 */
export function abrirModal({ titulo, conteudo, acoes = [] }) {
  const id = `modal-${Math.random().toString(36).slice(2, 8)}`;
  const dlg = h('dialog', { class: 'modal', 'aria-labelledby': id });
  const fechar = () => { dlg.close(); };
  const botoes = (acoes.length ? acoes : [{ texto: t('comum.fechar'), fecha: true }]).map((a) =>
    h('button', {
      type: 'button',
      class: ['btn', a.classe || ''],
      onClick: () => {
        const r = a.aoClicar ? a.aoClicar(dlg) : undefined;
        if (a.fecha !== false && r !== false) fechar();
      }
    }, a.texto));
  dlg.append(
    h('h2', { id, class: 'modal-titulo' }, titulo),
    h('div', { class: 'modal-corpo' }, conteudo),
    h('div', { class: 'modal-acoes' }, botoes)
  );
  dlg.addEventListener('close', () => dlg.remove());
  document.body.appendChild(dlg);
  dlg.showModal();
  return dlg;
}

export function confirmar(titulo, texto, textoSim) {
  return new Promise((resolver) => {
    let resposta = false;
    const dlg = abrirModal({
      titulo,
      conteudo: h('p', {}, texto),
      acoes: [
        { texto: t('comum.cancelar') },
        { texto: textoSim || t('comum.confirmar'), classe: 'btn-perigo', aoClicar: () => { resposta = true; } }
      ]
    });
    dlg.addEventListener('close', () => resolver(resposta));
  });
}
