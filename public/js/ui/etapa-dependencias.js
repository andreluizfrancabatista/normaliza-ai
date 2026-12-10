/*
 * Etapa "dependências funcionais": o aluno escolhe atributos do lado esquerdo
 * (determinante) e do lado direito (dependentes) e monta a lista de DFs.
 * Tudo com botões alternáveis (aria-pressed): funciona com mouse, toque e teclado.
 */
import { h, anunciar } from './dom.js';
import { t } from '../i18n.js';
import { validarDependencias } from '../motor/validador.js';
import { textoDF, canon } from '../motor/df.js';
import { feedback, feedbackErros, botao } from './comum.js';

export function etapaDependencias(ctx) {
  const { fase, r } = ctx;
  r.dfs = r.dfs || [];
  r.dfSel = r.dfSel || { de: [], para: [] };
  const sel = r.dfSel;
  const ok = Boolean(r.dependenciasOk);

  const alternar = (lado, a) => {
    const lista = sel[lado];
    const i = lista.indexOf(a);
    if (i >= 0) lista.splice(i, 1); else lista.push(a);
    anunciar(t('dependencias.anuncioAlternar', {
      atributo: a,
      estado: t(i >= 0 ? 'dependencias.desmarcado' : 'dependencias.marcado'),
      lado: t(lado === 'de' ? 'dependencias.determinante' : 'dependencias.dependentes')
    }));
    ctx.salvar();
    ctx.atualizar();
  };

  const grupo = (lado, legenda) => h('fieldset', { class: ['grupo-atributos', `lado-${lado}`], disabled: ok },
    h('legend', {}, legenda),
    h('div', { class: 'chips' }, fase.universo.map((a) => h('button', {
      type: 'button', class: ['chip', sel[lado].includes(a) ? 'marcado' : ''],
      'aria-pressed': sel[lado].includes(a) ? 'true' : 'false', 'data-foco': `${lado}-${a}`,
      onClick: () => alternar(lado, a)
    }, a))));

  const nova = { de: canon(sel.de), para: canon(sel.para.filter((a) => !sel.de.includes(a))) };
  const valida = nova.de.length > 0 && nova.para.length > 0;
  const adicionar = () => {
    const txt = textoDF(nova);
    if (r.dfs.some((d) => textoDF(d) === txt)) { anunciar(t('dependencias.repetida')); return; }
    r.dfs.push(nova);
    sel.de = []; sel.para = [];
    ctx.ultimoResultado = null;
    anunciar(t('dependencias.adicionada', { df: txt }));
    ctx.salvar();
    ctx.atualizar();
  };

  const lista = r.dfs.length
    ? h('ul', { class: 'lista-dfs' }, r.dfs.map((d, i) => h('li', {},
      h('code', {}, textoDF(d)),
      ok ? null : h('button', {
        type: 'button', class: 'btn btn-icone', 'aria-label': t('dependencias.remover', { df: textoDF(d) }), 'data-foco': `rem-${i}`,
        onClick: () => { r.dfs.splice(i, 1); ctx.ultimoResultado = null; ctx.salvar(); ctx.atualizar(); }
      }, '×'))))
    : h('p', { class: 'dim' }, t('dependencias.nenhuma'));

  const verificar = () => {
    const res = validarDependencias(fase, r.dfs);
    ctx.tentativa('dependencias', res);
    if (res.ok) r.dependenciasOk = true;
    ctx.ultimoResultado = res;
    ctx.salvar();
    ctx.atualizar(true);
  };

  return h('div', { class: 'etapa-dependencias' },
    ok ? null : h('div', { class: 'montador' },
      grupo('de', t('dependencias.determinante')),
      h('div', { class: 'seta', 'aria-hidden': 'true' }, '→'),
      grupo('para', t('dependencias.dependentes'))),
    ok ? null : h('div', { class: 'previa' },
      h('span', { class: 'dim' }, valida ? t('dependencias.previa', { df: textoDF(nova) }) : t('dependencias.previaVazia')),
      h('div', { class: 'acoes' },
        botao(t('dependencias.limparSelecao'), () => { sel.de = []; sel.para = []; ctx.salvar(); ctx.atualizar(); }, { classe: 'btn-fantasma', foco: 'limpar' }),
        botao(t('dependencias.adicionar'), adicionar, { classe: 'btn-secundario', foco: 'adicionar', desativado: !valida }))),
    h('h3', {}, t('dependencias.suas')),
    lista,
    ok
      ? h('div', {}, feedback('sucesso', t('dependencias.certo')),
        h('div', { class: 'acoes' }, botao(t('comum.continuar'), () => ctx.concluirEtapa(), { classe: 'btn-primario', foco: 'continuar' })))
      : h('div', {},
        ctx.ultimoResultado && !ctx.ultimoResultado.ok ? feedbackErros(ctx.ultimoResultado.erros) : null,
        h('div', { class: 'acoes' }, botao(t('fase.verificar'), verificar, { classe: 'btn-primario', foco: 'verificar' }))));
}
