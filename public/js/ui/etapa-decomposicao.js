/*
 * Etapa "decomposição": o aluno cria tabelas, coloca atributos, marca PK e FK
 * e valida. Três formas de mover um atributo:
 *   1. arrastar (mouse, caneta ou toque);
 *   2. clicar no atributo e depois em "Colocar aqui" na tabela;
 *   3. teclado: Tab até o atributo, Enter, Tab até "Colocar aqui", Enter (Esc cancela).
 */
import { h, anunciar, icone } from './dom.js';
import { t } from '../i18n.js';
import { arrastavel } from './arrastar.js';
import { validarDecomposicao } from '../motor/validador.js';
import { feedbackErros, botao } from './comum.js';

/** Converte o rascunho (FK por atributo, referência por id da tabela) no formato do validador. */
export function paraValidador(tabelas) {
  const nomePorId = Object.fromEntries(tabelas.map((tb) => [tb.id, tb.nome]));
  return {
    tabelas: tabelas.map((tb) => ({
      nome: tb.nome,
      atributos: tb.atributos,
      pk: tb.pk,
      fks: Object.entries(tb.fk || {})
        .filter(([a, ref]) => ref && tb.atributos.includes(a))
        .map(([a, ref]) => ({ atributos: [a], referencia: nomePorId[ref] || ref }))
    }))
  };
}

export function etapaDecomposicao(ctx) {
  const { fase, r } = ctx;
  if (!r.tabelas) {
    r.tabelas = [{ id: 't1', nome: t('decomposicao.nomePadrao', { n: 1 }), atributos: [], pk: [], fk: {} }];
    r.proximoId = 2;
  }
  const sel = ctx.selecao || null; // { atributo, origem } (não é salvo)

  const tabelaPorId = (id) => r.tabelas.find((tb) => tb.id === id);

  const colocar = (dados, idDestino) => {
    const destino = tabelaPorId(idDestino);
    if (!destino) return;
    const { atributo, origem } = dados;
    ctx.selecao = null;
    if (origem === idDestino) { ctx.atualizar(); return; }
    if (destino.atributos.includes(atributo)) {
      anunciar(t('decomposicao.jaEsta', { atributo, tabela: destino.nome }));
      ctx.atualizar();
      return;
    }
    destino.atributos.push(atributo);
    if (origem) {
      const o = tabelaPorId(origem);
      if (o) {
        o.atributos = o.atributos.filter((a) => a !== atributo);
        o.pk = o.pk.filter((a) => a !== atributo);
        delete o.fk[atributo];
      }
      anunciar(t('decomposicao.movido', { atributo, tabela: destino.nome }));
    } else {
      anunciar(t('decomposicao.colocado', { atributo, tabela: destino.nome }));
    }
    ctx.ultimoResultado = null;
    ctx.salvar();
    ctx.atualizar();
  };

  const selecionar = (atributo, origem) => {
    if (sel && sel.atributo === atributo && sel.origem === origem) ctx.selecao = null;
    else {
      ctx.selecao = { atributo, origem };
      anunciar(t('decomposicao.selecionado', { atributo }));
    }
    ctx.atualizar();
  };

  const chip = (atributo, origem, extra = null) => {
    const ativo = sel && sel.atributo === atributo && sel.origem === origem;
    const el = h('button', {
      type: 'button', class: ['chip', 'chip-arrastavel', ativo ? 'selecionado' : ''],
      'aria-pressed': ativo ? 'true' : 'false', 'data-foco': `chip-${origem || 'pool'}-${atributo}`,
      onClick: () => selecionar(atributo, origem),
      onKeydown: (e) => { if (e.key === 'Escape') { ctx.selecao = null; ctx.atualizar(); } }
    }, atributo, extra);
    arrastavel(el, { dados: { atributo, origem }, aoSoltar: colocar });
    return el;
  };

  /* --------------------------------------------------------- atributos */
  const usos = (a) => r.tabelas.filter((tb) => tb.atributos.includes(a)).length;
  const pool = h('section', { class: 'pool', 'aria-labelledby': 'pool-titulo' },
    h('h3', { id: 'pool-titulo' }, t('decomposicao.atributos')),
    h('p', { class: 'dim pequeno' }, t('decomposicao.atributosAjuda')),
    h('div', { class: 'chips' }, fase.universo.map((a) => {
      const n = usos(a);
      return chip(a, null, h('span', { class: ['contagem', n ? '' : 'zero'] },
        n ? t('decomposicao.usos', { n }) : t('decomposicao.naoUsado')));
    })));

  /* ------------------------------------------------------------ tabelas */
  const cartao = (tb) => {
    const outras = r.tabelas.filter((o) => o.id !== tb.id);
    const linhas = tb.atributos.map((a) => {
      const ehPk = tb.pk.includes(a);
      return h('li', { class: ['attr-linha', ehPk ? 'eh-pk' : ''] },
        chip(a, tb.id),
        h('button', {
          type: 'button', class: ['btn', 'btn-chave', ehPk ? 'ativo' : ''], 'aria-pressed': ehPk ? 'true' : 'false',
          'aria-label': t('decomposicao.pkRotulo', { atributo: a }), title: t('decomposicao.pkRotulo', { atributo: a }),
          'data-foco': `pk-${tb.id}-${a}`,
          onClick: () => {
            tb.pk = ehPk ? tb.pk.filter((x) => x !== a) : [...tb.pk, a];
            ctx.ultimoResultado = null; ctx.salvar(); ctx.atualizar();
          }
        }, icone('chave-primaria'), t('decomposicao.pk')),
        h('label', { class: ['fk', tb.fk[a] ? 'ativo' : ''], title: t('decomposicao.fkRotulo', { atributo: a }) },
          icone('chave-estrangeira'),
          h('span', { class: 'sr-only' }, t('decomposicao.fkRotulo', { atributo: a })),
          h('select', {
            'data-foco': `fk-${tb.id}-${a}`,
            onChange: (e) => {
              if (e.target.value) tb.fk[a] = e.target.value; else delete tb.fk[a];
              ctx.ultimoResultado = null; ctx.salvar(); ctx.atualizar();
            }
          },
          h('option', { value: '' }, t('decomposicao.fkNenhuma')),
          outras.map((o) => h('option', { value: o.id, selected: tb.fk[a] === o.id }, t('decomposicao.fkPara', { tabela: o.nome }))))),
        h('button', {
          type: 'button', class: 'btn btn-icone', 'aria-label': t('decomposicao.removerAtributo', { atributo: a, tabela: tb.nome }),
          'data-foco': `rem-${tb.id}-${a}`,
          onClick: () => {
            tb.atributos = tb.atributos.filter((x) => x !== a);
            tb.pk = tb.pk.filter((x) => x !== a);
            delete tb.fk[a];
            anunciar(t('decomposicao.removido', { atributo: a, tabela: tb.nome }));
            ctx.ultimoResultado = null; ctx.salvar(); ctx.atualizar();
          }
        }, '×'));
    });

    return h('article', { class: ['cartao-tabela', sel ? 'aceitando' : ''], 'data-alvo': tb.id },
      h('header', {},
        icone('tabela'),
        h('label', { class: 'sr-only', for: `nome-${tb.id}` }, t('decomposicao.nomeTabela')),
        h('input', {
          id: `nome-${tb.id}`, class: 'nome-tabela', value: tb.nome, spellcheck: 'false', autocomplete: 'off',
          'data-foco': `nome-${tb.id}`,
          onInput: (e) => { tb.nome = e.target.value.trim(); ctx.ultimoResultado = null; ctx.salvar(); },
          onChange: () => ctx.atualizar()
        }),
        h('button', {
          type: 'button', class: 'btn btn-icone', 'aria-label': t('decomposicao.removerTabela', { tabela: tb.nome }),
          'data-foco': `remtab-${tb.id}`,
          onClick: () => {
            r.tabelas = r.tabelas.filter((o) => o !== tb);
            r.tabelas.forEach((o) => { Object.keys(o.fk).forEach((k) => { if (o.fk[k] === tb.id) delete o.fk[k]; }); });
            ctx.ultimoResultado = null; ctx.salvar(); ctx.atualizar();
          }
        }, '×')),
      tb.atributos.length
        ? h('ul', { class: 'attrs' }, linhas)
        : h('p', { class: 'soltar-aqui dim' }, t('decomposicao.soltarAqui')),
      sel ? h('button', {
        type: 'button', class: 'btn btn-secundario btn-colocar', 'data-foco': `colocar-${tb.id}`,
        'aria-label': t('decomposicao.colocarAquiRotulo', { atributo: sel.atributo, tabela: tb.nome }),
        onClick: () => colocar(sel, tb.id)
      }, t('decomposicao.colocarAqui')) : null);
  };

  const novaTabela = () => {
    const n = r.proximoId++;
    r.tabelas.push({ id: `t${n}`, nome: t('decomposicao.nomePadrao', { n: r.tabelas.length + 1 }), atributos: [], pk: [], fk: {} });
    ctx.ultimoResultado = null;
    ctx.salvar();
    ctx.atualizar();
    const input = document.getElementById(`nome-t${n}`);
    if (input) { input.focus(); input.select(); }
  };

  const validar = () => {
    const res = validarDecomposicao(fase, paraValidador(r.tabelas));
    ctx.tentativa('decomposicao', res);
    ctx.ultimoResultado = res;
    ctx.salvar();
    if (res.ok) ctx.concluirEtapa(res);
    else ctx.atualizar(true);
  };

  return h('div', { class: 'etapa-decomposicao' },
    pool,
    sel ? h('div', { class: 'aviso-selecao', role: 'status' },
      t('decomposicao.selecionado', { atributo: sel.atributo }), ' ',
      botao(t('decomposicao.cancelarSelecao'), () => { ctx.selecao = null; ctx.atualizar(); }, { classe: 'btn-pequeno btn-fantasma', foco: 'cancelar-sel' })) : null,
    h('div', { class: 'tabelas' },
      r.tabelas.length ? r.tabelas.map(cartao) : h('p', { class: 'dim' }, t('decomposicao.semTabelas')),
      h('button', { type: 'button', class: 'btn btn-nova-tabela', onClick: novaTabela, 'data-foco': 'nova-tabela' }, '+ ', t('decomposicao.novaTabela'))),
    ctx.ultimoResultado && !ctx.ultimoResultado.ok ? feedbackErros(ctx.ultimoResultado.erros) : null,
    h('div', { class: 'acoes' }, botao(t('decomposicao.validar'), validar, { classe: 'btn-primario', foco: 'validar' })));
}
