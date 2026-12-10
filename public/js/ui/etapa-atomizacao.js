/*
 * Etapa "atomização" (1FN): o aluno classifica cada coluna da tabela bruta como
 * atômica, composta, multivalorada ou parte de um grupo repetido.
 */
import { h } from './dom.js';
import { t } from '../i18n.js';
import { textoCelula } from '../motor/fase.js';
import { validarAtomizacao } from '../motor/validador.js';
import { feedback, feedbackErros, botao, tabelaDados } from './comum.js';

const OPCOES = ['atomico', 'composto', 'multivalorado', 'grupo'];

export function etapaAtomizacao(ctx) {
  const { json, fase, r } = ctx;
  r.atomizacao = r.atomizacao || { classificacao: {}, ok: false };
  const est = r.atomizacao;
  const cols = json.tabela.colunas.map((c) => c.id);

  const tabela = h('div', { class: 'tabela-rolagem', tabindex: '-1' },
    h('table', { class: 'dados dados-atomizacao' },
      h('caption', {}, t('fase.tabela', { nome: json.tabela.nome })),
      h('thead', {},
        h('tr', {}, h('th', { scope: 'col', class: 'col-linha' }, t('fase.linha')), cols.map((c) => h('th', { scope: 'col' }, c))),
        h('tr', { class: 'linha-classificacao' }, h('td', {}), cols.map((c) => h('td', {},
          h('select', {
            'aria-label': t('atomizacao.classificar', { coluna: c }), 'data-foco': `cls-${c}`, disabled: est.ok,
            class: (est.classificacao[c] || 'atomico') !== 'atomico' ? 'marcado' : '',
            onChange: (e) => {
              est.classificacao[c] = e.target.value;
              e.target.classList.toggle('marcado', e.target.value !== 'atomico');
              ctx.ultimoResultado = null; ctx.salvar();
            }
          }, OPCOES.map((o) => h('option', { value: o, selected: (est.classificacao[c] || 'atomico') === o }, t(`atomizacao.opcoes.${o}`)))))))),
      h('tbody', {}, json.linhas.map((l, i) => h('tr', {},
        h('th', { scope: 'row', class: 'col-linha' }, String(i + 1)),
        cols.map((c) => { const v = textoCelula(l[c]); return h('td', { class: v ? '' : 'vazio' }, v || t('fase.vazio')); }))))));

  const verificar = () => {
    const res = validarAtomizacao(fase, est.classificacao);
    ctx.tentativa('atomizacao', res);
    if (res.ok) est.ok = true;
    ctx.ultimoResultado = res;
    ctx.salvar();
    ctx.atualizar(true);
  };

  if (est.ok) {
    return h('div', { class: 'etapa-atomizacao' },
      feedback('sucesso', t('atomizacao.certo')),
      tabelaDados(fase.universo, fase.linhasAtomicas, t('fase.tabelaAtomica', { nome: json.tabela.nome })),
      h('div', { class: 'acoes' }, botao(t('comum.continuar'), () => ctx.concluirEtapa(), { classe: 'btn-primario', foco: 'continuar' })));
  }

  return h('div', { class: 'etapa-atomizacao' },
    h('p', { class: 'dim' }, t('atomizacao.legenda')),
    tabela,
    ctx.ultimoResultado && !ctx.ultimoResultado.ok ? feedbackErros(ctx.ultimoResultado.erros) : null,
    h('div', { class: 'acoes' }, botao(t('fase.verificar'), verificar, { classe: 'btn-primario', foco: 'verificar' })));
}
