/*
 * Normaliza Aí - tela de uma fase: cena, caso (regras e dados) e etapas.
 */
import { h, renderizar, anunciar, icone } from './dom.js';
import { t, textosFase } from '../i18n.js';
import { prepararFase } from '../motor/fase.js';
import { gerarSQL } from '../motor/sql.js';
import { registrar } from '../eventos/eventos.js';
import * as progresso from '../progresso.js';
import { criarCena } from './cena.js';
import { abrirModal, confirmar } from './modal.js';
import { tabelaDados, feedback, botao } from './comum.js';
import { etapaAnomalias } from './etapa-anomalias.js';
import { etapaAtomizacao } from './etapa-atomizacao.js';
import { etapaDependencias } from './etapa-dependencias.js';
import { etapaDecomposicao } from './etapa-decomposicao.js';
import { FORMAS, nivel } from '../motor/formas-normais.js';

const ETAPAS = {
  anomalias: etapaAnomalias,
  atomizacao: etapaAtomizacao,
  dependencias: etapaDependencias,
  decomposicao: etapaDecomposicao
};

/**
 * app: { raiz, indice, historia, carregarFase(hId, n), ir(rota), modoTeste }
 */
export async function telaFase(app, historia, n) {
  const json = await app.carregarFase(historia.id, n);
  const fase = prepararFase(json);
  const tx = textosFase(json);
  const id = historia.id;
  const salvarDe = !app.modoTeste;

  let r = (salvarDe && progresso.rascunho(id, n)) || null;
  const retomada = Boolean(r);
  if (!r) r = { etapa: 0, dicas: 0, tentativas: 0, tempoMs: 0, introVista: false };

  let inicio = Date.now();
  const acumularTempo = () => { const agora = Date.now(); r.tempoMs += agora - inicio; inicio = agora; };
  const salvar = () => { acumularTempo(); if (salvarDe && !r.concluida) progresso.salvarRascunho(id, n, r); };
  const aoOcultar = () => { if (document.visibilityState === 'hidden') salvar(); };
  document.addEventListener('visibilitychange', aoOcultar);
  app.aoSair(() => { document.removeEventListener('visibilitychange', aoOcultar); if (!r.concluida) salvar(); });

  registrar('fase_iniciada', { historia: id, fase: n, retomada });

  /* ------------------------------------------------------------- layout */
  document.title = `${tx.titulo} - ${t('app.titulo')}`;
  const cena = criarCena({ historia, fundo: historia.fundos.fase, protagonista: historia.protagonista });

  const btnDicas = h('button', { type: 'button', class: 'btn btn-dica', onClick: () => mostrarDicas() });
  const atualizarBtnDicas = () => {
    btnDicas.replaceChildren(icone('dica'), t('fase.dicas', { usadas: r.dicas, total: tx.dicas.length }));
  };
  atualizarBtnDicas();

  const indicador = h('p', { class: 'indicador-etapa' });
  const barra = h('header', { class: 'barra-fase' },
    h('button', { type: 'button', class: 'btn btn-fantasma', onClick: () => app.ir(`#/${id}`) }, '← ', t('fase.voltarMapa')),
    h('div', { class: 'barra-titulo' },
      h('h1', {}, tx.titulo),
      indicador),
    btnDicas);

  const caso = h('aside', { class: 'caso', 'aria-label': t('fase.missao') });
  const painel = h('section', { class: 'painel-etapa', id: 'conteudo', tabindex: '-1' });
  const principal = h('main', { class: 'trabalho' }, caso, painel);

  const rodape = h('footer', { class: 'rodape-fase' },
    h('button', {
      type: 'button', class: 'btn btn-fantasma btn-pequeno',
      onClick: async () => {
        if (await confirmar(t('fase.refazer'), t('fase.refazerConfirma'), t('fase.refazer'))) {
          r.concluida = true; // impede o salvamento ao sair
          if (salvarDe) progresso.descartarRascunho(id, n);
          registrar('fase_reiniciada', { historia: id, fase: n });
          app.recarregar();
        }
      }
    }, t('fase.refazer')));

  renderizar(app.raiz, barra, cena.el, principal, rodape);
  document.body.dataset.historia = id;

  /* ------------------------------------------------------------- dicas */
  function mostrarDicas() {
    const lista = () => h('ol', { class: 'lista-dicas' }, tx.dicas.slice(0, r.dicas).map((d) => h('li', {}, d)));
    const corpo = h('div', {});
    const desenhar = () => {
      corpo.replaceChildren(
        r.dicas ? lista() : null,
        r.dicas >= tx.dicas.length ? h('p', { class: 'dim' }, t('fase.semMaisDicas')) : null);
    };
    desenhar();
    abrirModal({
      titulo: t('fase.dicas', { usadas: r.dicas, total: tx.dicas.length }),
      conteudo: corpo,
      acoes: [
        { texto: t('comum.fechar') },
        ...(r.dicas < tx.dicas.length ? [{
          texto: t('fase.dicaTitulo', { n: r.dicas + 1 }), classe: 'btn-primario', fecha: false,
          aoClicar: (dlg) => {
            r.dicas++;
            registrar('dica_usada', { historia: id, fase: n, numero: r.dicas });
            salvar();
            atualizarBtnDicas();
            desenharCaso();
            cena.dizer(tx.dicas[r.dicas - 1], 'pensativo');
            desenhar();
            dlg.querySelector('.modal-titulo').textContent = t('fase.dicas', { usadas: r.dicas, total: tx.dicas.length });
            if (r.dicas >= tx.dicas.length) dlg.querySelector('.btn-primario')?.remove();
          }
        }] : [])
      ]
    });
  }

  /* ------------------------------------------------------- caso (lado) */
  function desenharCaso() {
    const etapaAtual = json.etapas[r.etapa];
    const atomizado = !json.etapas.includes('atomizacao') || (r.atomizacao && r.atomizacao.ok);
    let tabela = null;
    if (etapaAtual !== 'anomalias' && etapaAtual !== 'atomizacao') {
      tabela = atomizado
        ? tabelaDados(fase.universo, fase.linhasAtomicas,
          t(json.etapas.includes('atomizacao') ? 'fase.tabelaAtomica' : 'fase.tabela', { nome: json.tabela.nome }))
        : null;
    }
    renderizar(caso,
      h('section', { class: 'bloco-missao' }, h('h2', {}, t('fase.missao')), h('p', {}, tx.missao)),
      tx.regras && tx.regras.length ? h('section', { class: 'bloco-regras' },
        h('h2', {}, t('fase.regras')),
        h('ol', {}, tx.regras.map((x) => h('li', {}, x))),
        json.etapas.includes('dependencias') ? h('p', { class: 'dim pequeno' }, t('fase.regrasAjuda')) : null) : null,
      tabela,
      r.dicas ? h('section', { class: 'bloco-dicas' },
        h('h2', {}, icone('dica'), ' ', t('fase.dica')),
        h('ol', {}, tx.dicas.slice(0, r.dicas).map((d) => h('li', {}, d)))) : null);
  }

  /* ----------------------------------------------------------- etapas */
  const ctx = {
    fase, json, tx, r, salvar,
    ultimoResultado: null,
    selecao: null,
    atualizar: (rolar = false) => desenharEtapa(rolar),
    tentativa: (etapa, res) => {
      r.tentativas++;
      const tipos = res.erros.map((e) => e.tipo);
      registrar('tentativa', { historia: id, fase: n, etapa, correta: res.ok, tipoErro: tipos[0] || null, erros: tipos });
      if (res.ok) cena.expressao('comemorando');
      else {
        cena.expressao('frustrado');
        setTimeout(() => cena.expressao('pensativo'), 1600);
      }
    },
    concluirEtapa: (resultado) => {
      if (r.etapa < json.etapas.length - 1) {
        r.etapa++;
        ctx.ultimoResultado = null;
        salvar();
        desenharCaso();
        desenharEtapa(true);
        cena.dizer(t(`etapas.${json.etapas[r.etapa]}.instrucao`), 'neutro');
        painel.focus({ preventScroll: true });
      } else {
        concluirFase(resultado);
      }
    }
  };

  function desenharEtapa(rolar = false) {
    const nome = json.etapas[r.etapa];
    indicador.textContent = `${t('fase.etapaDe', { n: r.etapa + 1, total: json.etapas.length })}: ${t(`etapas.${nome}.nome`)}`;
    const passos = h('ol', { class: 'passos', 'aria-label': t('fase.etapaDe', { n: r.etapa + 1, total: json.etapas.length }) },
      json.etapas.map((e, i) => h('li', {
        class: [i < r.etapa ? 'feito' : '', i === r.etapa ? 'atual' : ''],
        'aria-current': i === r.etapa ? 'step' : null
      }, t(`etapas.${e}.nome`))));
    renderizar(painel,
      passos,
      h('h2', {}, t(`etapas.${nome}.nome`)),
      h('p', { class: 'instrucao' }, t(`etapas.${nome}.instrucao`)),
      ETAPAS[nome](ctx));
    if (rolar) {
      const fb = painel.querySelector('.feedback');
      if (fb) fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  /* --------------------------------------------------------- conclusão */
  function concluirFase(resultado) {
    acumularTempo();
    r.concluida = true;
    const resumo = {
      tempoMs: r.tempoMs, tentativas: r.tentativas, dicas: r.dicas,
      forma: resultado && resultado.formaAlcancada ? resultado.formaAlcancada : null
    };
    if (salvarDe) progresso.concluir(id, n, resumo);
    registrar('fase_concluida', { historia: id, fase: n, ...resumo });

    const normais = historia.fases.filter((x) => !app.ehBonus(historia, x));
    const ultimaNormal = normais[normais.length - 1];
    let terminouHistoria = false;
    if (n === ultimaNormal && salvarDe && progresso.marcarHistoriaFinalizada(id)) {
      terminouHistoria = true;
      registrar('historia_concluida', { historia: id, ...progresso.totais(id) });
    }

    const idx = historia.fases.indexOf(n);
    const proxima = historia.fases[idx + 1];
    let destino = null;
    if (n === ultimaNormal) destino = { texto: t('comum.continuar'), rota: `#/${id}/final` };
    else if (proxima && !app.ehBonus(historia, proxima)) destino = { texto: t('fase.proximaFase'), rota: `#/${id}/${proxima}` };

    const tabelasOk = resultado && resultado.tabelas;
    const alvo = json.formaAlvo;
    const blocoSQL = tabelasOk ? (() => {
      const sql = gerarSQL(resultado.tabelas, fase.tipos);
      const btnCopiar = botao(t('comum.copiar'), async () => {
        try { await navigator.clipboard.writeText(sql); btnCopiar.textContent = t('comum.copiado'); } catch (e) { /* sem permissão */ }
      }, { classe: 'btn-pequeno' });
      return h('section', { class: 'bloco-sql' },
        h('h3', {}, t('decomposicao.sql')),
        h('p', { class: 'dim pequeno' }, t('decomposicao.sqlAjuda'), ' ', t('decomposicao.tipos')),
        h('pre', { tabindex: '0' }, h('code', {}, sql)),
        btnCopiar);
    })() : null;

    const mensagens = [];
    if (tabelasOk) {
      mensagens.push(t('decomposicao.formaAlcancada', {
        forma: alvo, preservacao: json.exigirPreservacao === false ? '' : t('decomposicao.comPreservacao')
      }));
      if (resumo.forma && nivel(resumo.forma) > nivel(alvo) && alvo !== FORMAS[3]) {
        mensagens.push(t('decomposicao.acimaDoAlvo', { forma: resumo.forma }));
      }
    }

    renderizar(principal, h('section', { class: 'resultado', id: 'conteudo', tabindex: '-1' },
      feedback('sucesso', t('fase.concluida'), mensagens.map((m) => h('p', {}, m))),
      blocoSQL,
      h('p', { class: 'dim' },
        t('fase.tempo', { min: Math.max(1, Math.round(resumo.tempoMs / 60000)) }), ' - ',
        t('fase.resumoTentativas', { tentativas: resumo.tentativas, dicas: resumo.dicas })),
      h('div', { class: 'acoes' },
        botao(t('fase.voltarAoMapa'), () => app.ir(`#/${id}`), { classe: 'btn-fantasma' }),
        destino ? botao(destino.texto, () => app.ir(destino.rota), { classe: 'btn-primario', foco: 'proxima' }) : null)));
    btnDicas.hidden = true;
    indicador.textContent = t('fase.concluida');
    anunciar(t('fase.concluida'));
    cena.falar(tx.conclusao).then(() => {
      const b = principal.querySelector('[data-foco="proxima"]');
      if (b) b.focus();
    });
    if (terminouHistoria) app.historiaTerminada = id;
  }

  /* ------------------------------------------------------------ início */
  desenharCaso();
  desenharEtapa();
  const token = app.token;
  if (!r.introVista) {
    await cena.falar(tx.falas);
    if (token !== app.token) return;
    r.introVista = true;
    salvar();
  }
  cena.dizer(tx.missao, 'neutro');
  painel.focus({ preventScroll: true });

}
