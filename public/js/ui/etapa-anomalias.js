/*
 * Etapa "anomalias": o aluno marca células, linhas ou colunas na tabela e
 * classifica a anomalia (inserção, atualização ou exclusão).
 */
import { h } from './dom.js';
import { t } from '../i18n.js';
import { textoCelula } from '../motor/fase.js';
import { validarAnomalia } from '../motor/validador.js';
import { feedback, feedbackErros, botao } from './comum.js';

const chave = (tipoSel, item) => (tipoSel === 'celulas' ? `${item[0]}:${item[1]}` : String(item));

export function etapaAnomalias(ctx) {
  const { json, tx, r } = ctx;
  r.anomalias = r.anomalias || { atual: 0, respostas: {}, resolvidas: {} };
  const estado = r.anomalias;
  const perguntas = json.anomalias;
  const q = perguntas[estado.atual];
  const txq = tx.anomalias[q.id];
  const resp = estado.respostas[q.id] || (estado.respostas[q.id] = { tipo: null, selecao: [] });
  const resolvida = Boolean(estado.resolvidas[q.id]);
  const marcados = new Set(resp.selecao.map((s) => chave(q.selecao, s)));

  const alternar = (item) => {
    if (resolvida) return;
    const k = chave(q.selecao, item);
    if (marcados.has(k)) resp.selecao = resp.selecao.filter((s) => chave(q.selecao, s) !== k);
    else resp.selecao.push(item);
    ctx.ultimoResultado = null;
    ctx.salvar();
    ctx.atualizar();
  };

  const cols = json.tabela.colunas.map((c) => c.id);
  const marcavel = (item, conteudo, rotulo, foco) => h('button', {
    type: 'button', class: ['marca', marcados.has(chave(q.selecao, item)) ? 'marcado' : ''],
    'aria-pressed': marcados.has(chave(q.selecao, item)) ? 'true' : 'false',
    'aria-label': rotulo, 'data-foco': foco, disabled: resolvida,
    onClick: () => alternar(item)
  }, conteudo);

  const tabela = h('div', { class: 'tabela-rolagem', tabindex: '-1' },
    h('table', { class: ['dados', `selecao-${q.selecao}`] },
      h('caption', {}, t('fase.tabela', { nome: json.tabela.nome })),
      h('thead', {}, h('tr', {},
        h('th', { scope: 'col', class: 'col-linha' }, t('fase.linha')),
        cols.map((c) => h('th', { scope: 'col' }, q.selecao === 'colunas'
          ? marcavel(c, c, t('anomalias.marcarColuna', { coluna: c }), `col-${c}`)
          : c)))),
      h('tbody', {}, json.linhas.map((l, i) => h('tr', { class: q.selecao === 'linhas' && marcados.has(String(i)) ? 'linha-marcada' : '' },
        h('th', { scope: 'row', class: 'col-linha' }, q.selecao === 'linhas'
          ? marcavel(i, String(i + 1), t('anomalias.marcarLinha', { linha: i + 1 }), `lin-${i}`)
          : String(i + 1)),
        cols.map((c) => {
          const v = textoCelula(l[c]) || t('fase.vazio');
          return h('td', { class: q.selecao === 'colunas' && marcados.has(c) ? 'coluna-marcada' : '' }, q.selecao === 'celulas'
            ? marcavel([i, c], v, t('anomalias.marcarCelula', { coluna: c, linha: i + 1 }) + `: ${v}`, `cel-${i}-${c}`)
            : v);
        }))))));

  const tipos = h('fieldset', { class: 'grupo-opcoes', disabled: resolvida },
    h('legend', {}, t('anomalias.tipoPergunta')),
    ['insercao', 'atualizacao', 'exclusao'].map((tp) => h('label', { class: 'opcao' },
      h('input', {
        type: 'radio', name: `tipo-${q.id}`, value: tp, checked: resp.tipo === tp, 'data-foco': `tipo-${tp}`,
        onChange: () => { resp.tipo = tp; ctx.ultimoResultado = null; ctx.salvar(); ctx.atualizar(); }
      }),
      ' ', t(`anomalias.tipos.${tp}`))));

  const verificar = () => {
    const res = validarAnomalia(q, resp);
    ctx.tentativa('anomalias', res);
    if (res.ok) estado.resolvidas[q.id] = true;
    ctx.ultimoResultado = res;
    ctx.salvar();
    ctx.atualizar();
  };

  const ultima = estado.atual === perguntas.length - 1;
  let rodape;
  if (resolvida) {
    rodape = h('div', {},
      feedback('sucesso', `${t('anomalias.certo')} ${txq.explicacao}`),
      h('div', { class: 'acoes' }, ultima
        ? botao(t('comum.continuar'), () => ctx.concluirEtapa(), { classe: 'btn-primario', foco: 'continuar' })
        : botao(t('anomalias.proximaPergunta'), () => {
          estado.atual++; ctx.ultimoResultado = null; ctx.salvar(); ctx.atualizar(true);
        }, { classe: 'btn-primario', foco: 'proxima' })));
  } else {
    rodape = h('div', {},
      ctx.ultimoResultado && !ctx.ultimoResultado.ok ? feedbackErros(ctx.ultimoResultado.erros) : null,
      h('div', { class: 'acoes' },
        botao(t('anomalias.limpar'), () => { resp.selecao = []; ctx.salvar(); ctx.atualizar(); }, { classe: 'btn-fantasma', foco: 'limpar' }),
        botao(t('fase.verificar'), verificar, { classe: 'btn-primario', foco: 'verificar', desativado: !resp.tipo })));
  }

  return h('div', { class: 'etapa-anomalias' },
    h('p', { class: 'contador' }, t('anomalias.pergunta', { n: estado.atual + 1, total: perguntas.length })),
    h('p', { class: 'pergunta' }, txq.pergunta),
    h('p', { class: 'dim' }, t(`anomalias.selecao.${q.selecao}`), ' ', t('anomalias.marcados', { n: resp.selecao.length })),
    tabela,
    tipos,
    rodape);
}
