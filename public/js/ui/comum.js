/*
 * Normaliza Aí - componentes comuns das etapas.
 */
import { h, icone } from './dom.js';
import { t } from '../i18n.js';
import { textoCelula } from '../motor/fase.js';

/** Texto de um erro do validador no idioma atual. */
export function mensagemErro(erro) {
  const p = { ...erro.params };
  if (erro.tipo === 'fn1_marcacao_errada') p.marcado = t(`atomizacao.opcoes.${p.marcado}`);
  let msg = t(`erros.${erro.tipo}`, p);
  if (erro.tipo === 'juncao_com_perda' && p.extras > 0) msg += ' ' + t('erros.juncao_com_perda_amostra', p);
  return msg;
}

/**
 * Caixa de feedback. tipo: 'erro' | 'sucesso' | 'info'.
 * Mostra só o primeiro erro (e quantos faltam), para o aluno focar num problema por vez.
 */
export function feedback(tipo, conteudo, extra = null) {
  const nomeIcone = tipo === 'erro' ? 'erro' : tipo === 'sucesso' ? 'sucesso' : 'dica';
  return h('div', { class: ['feedback', `feedback-${tipo}`], role: tipo === 'erro' ? 'alert' : 'status' },
    icone(nomeIcone),
    h('div', {}, h('p', {}, conteudo), extra));
}

export function feedbackErros(erros) {
  if (!erros || !erros.length) return null;
  const mais = erros.length > 1 ? h('p', { class: 'dim' }, t('fase.maisErros', { n: erros.length - 1 })) : null;
  return feedback('erro', mensagemErro(erros[0]), mais);
}

/**
 * Tabela de dados somente leitura.
 * colunas: [ids]; linhas: [objetos]; legenda: texto do <caption>.
 */
export function tabelaDados(colunas, linhas, legenda) {
  return h('div', { class: 'tabela-rolagem', tabindex: '0', role: 'region', 'aria-label': legenda },
    h('table', { class: 'dados' },
      h('caption', {}, legenda),
      h('thead', {}, h('tr', {}, h('th', { scope: 'col', class: 'col-linha' }, t('fase.linha')), colunas.map((c) => h('th', { scope: 'col' }, c)))),
      h('tbody', {}, linhas.map((l, i) => h('tr', {},
        h('th', { scope: 'row', class: 'col-linha' }, String(i + 1)),
        colunas.map((c) => {
          const v = textoCelula(l[c]);
          return h('td', { class: v ? '' : 'vazio' }, v || t('fase.vazio'));
        }))))));
}

/** Botão padrão. */
export function botao(texto, aoClicar, { classe = '', foco = null, desativado = false, rotulo = null } = {}) {
  return h('button', {
    type: 'button', class: ['btn', classe], onClick: aoClicar,
    'data-foco': foco, disabled: desativado, 'aria-label': rotulo
  }, texto);
}
