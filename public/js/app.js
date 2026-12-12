/*
 * Normaliza Aí - ponto de entrada e rotas.
 *
 * Rotas (no hash, para funcionar em qualquer subcaminho, ex.: /normaliza-ai/):
 *   #/                      tela inicial (escolha da história)
 *   #/<historia>            mapa de fases
 *   #/<historia>/<NN>       fase
 *   #/<historia>/final      tela final
 *
 * Modo de teste: ?fase=detetive-06 abre a fase direto (todas liberadas),
 * sem salvar progresso no navegador e sem enviar eventos.
 */
import { carregarIdioma, idiomaPreferido, idiomaAtual, t } from './i18n.js';
import { usarSomenteMemoria } from './armazenamento.js';
import * as progresso from './progresso.js';
import { adicionarAdaptador, definirContexto, desligar, novaSessao, registrar } from './eventos/eventos.js';
import { criarAdaptadorLocal, lerEventosLocais } from './eventos/adaptador-local.js';
import { criarAdaptadorUmami } from './eventos/adaptador-umami.js';
import { CONFIG_UMAMI } from './analytics-config.js';
import { aceitouEstatisticas, escolha, navegadorPedeNaoRastrear } from './consentimento.js';
import { mostrarAvisoPrivacidade } from './ui/aviso-privacidade.js';
import { h } from './ui/dom.js';
import { telaInicio, telaMapa, telaFinal } from './ui/telas.js';
import { telaFase } from './ui/tela-fase.js';

const raiz = document.getElementById('app');
const params = new URLSearchParams(location.search);
const faseTeste = params.get('fase');

const cacheFases = new Map();
const saidas = [];

const app = {
  raiz,
  indice: null,
  modoTeste: Boolean(faseTeste),
  token: 0,

  async carregarFase(historiaId, n) {
    const k = `${historiaId}/${n}`;
    if (!cacheFases.has(k)) {
      cacheFases.set(k, fetch(`fases/${k}.json`, { cache: 'no-cache' }).then((r) => {
        if (!r.ok) throw new Error(`fase ${k}: HTTP ${r.status}`);
        return r.json();
      }));
    }
    return cacheFases.get(k);
  },

  /** Fase bônus: marcada com "bonus": true no próprio arquivo (lido do cache). */
  ehBonus(hist, n) {
    return Boolean(app.bonus[hist.id] && app.bonus[hist.id].includes(n));
  },
  bonus: {},

  ir(rota) {
    if (location.hash === rota) rotear();
    else location.hash = rota;
  },

  recarregar() {
    rotear();
  },

  /** Registra uma função a executar quando a tela atual for trocada. */
  aoSair(fn) {
    saidas.push(fn);
  }
};

function sairDaTela() {
  while (saidas.length) {
    try { saidas.pop()(); } catch (e) { /* ignora */ }
  }
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
}

async function rotear() {
  sairDaTela();
  app.token++;
  window.scrollTo(0, 0);
  const partes = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const hist = app.indice.historias.find((x) => x.id === partes[0]);
  try {
    if (!hist) {
      telaInicio(app);
    } else if (!partes[1]) {
      await telaMapa(app, hist);
    } else if (partes[1] === 'final') {
      telaFinal(app, hist);
    } else if (hist.fases.includes(partes[1])) {
      const n = partes[1];
      const livre = app.modoTeste || progresso.desbloqueada(hist.id, n, hist.fases, app.bonus[hist.id]);
      if (!livre) { app.ir(`#/${hist.id}`); return; }
      await telaFase(app, hist, n);
    } else {
      app.ir(`#/${hist.id}`);
      return;
    }
  } catch (e) {
    console.error(e);
    raiz.replaceChildren(h('p', { class: 'aviso' }, t('app.erroCarregar')));
  }
  const alvo = document.getElementById('conteudo');
  if (alvo && !document.querySelector('dialog[open]') && !raiz.querySelector('.dialogo.conversando')) alvo.focus({ preventScroll: true });
}

let estatisticasLigadas = false;
function ligarEstatisticas() {
  if (estatisticasLigadas) return;
  const umami = criarAdaptadorUmami(CONFIG_UMAMI, aceitouEstatisticas);
  if (umami) { adicionarAdaptador(umami); estatisticasLigadas = true; }
}
app.ligarEstatisticas = ligarEstatisticas;

async function iniciar() {
  try {
    await carregarIdioma(idiomaPreferido());
    const resp = await fetch('fases/indice.json', { cache: 'no-cache' });
    app.indice = await resp.json();
    // descobre as fases bônus (campo "bonus" de cada arquivo)
    for (const hist of app.indice.historias) {
      const jsons = await Promise.all(hist.fases.map((n) => app.carregarFase(hist.id, n)));
      app.bonus[hist.id] = hist.fases.filter((n, i) => jsons[i].bonus);
    }
  } catch (e) {
    console.error(e);
    raiz.replaceChildren(h('p', { class: 'aviso' }, 'Não foi possível carregar o jogo. / Could not load the game.'));
    return;
  }

  document.title = t('app.titulo');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('app.descricao'));
  const pular = document.querySelector('.pular');
  if (pular) {
    pular.textContent = t('app.pularConteudo');
    // não deixa o link mudar o hash (as rotas usam o hash)
    pular.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('conteudo')?.focus();
    });
  }

  if (app.modoTeste) {
    usarSomenteMemoria();
    desligar();
    document.body.prepend(h('div', { class: 'faixa-teste', role: 'note' }, t('app.modoTeste')));
  } else {
    definirContexto({ sessao: novaSessao(), idioma: idiomaAtual() });
    adicionarAdaptador(criarAdaptadorLocal());
    // Umami só depois do "aceito". Sem escolha registrada, mostra o aviso
    // (a menos que o navegador peça para não rastrear: aí nem pergunta).
    if (aceitouEstatisticas()) ligarEstatisticas();
    else if (!escolha() && !navegadorPedeNaoRastrear()) {
      mostrarAvisoPrivacidade({ aoAceitar: ligarEstatisticas });
    }
  }
  progresso.carregar();

  // ganchos para depuração e para integrações futuras (painel do professor)
  window.NormalizaAi = { registrar, adicionarAdaptador, definirContexto, lerEventosLocais };

  window.addEventListener('hashchange', rotear);
  if (faseTeste) {
    const [hid, n] = faseTeste.split('-');
    if (app.indice.historias.some((x) => x.id === hid)) {
      const destino = `#/${hid}/${n}`;
      if (location.hash !== destino) { location.hash = destino; return; }
    }
  }
  rotear();
}

iniciar();
