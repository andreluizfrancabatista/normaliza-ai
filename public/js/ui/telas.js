/*
 * Normaliza Aí - telas de início, mapa da história e final, e menus.
 */
import { h, renderizar, imagem, icone, anunciar } from './dom.js';
import { t, tLista, textosFase } from '../i18n.js';
import { registrar } from '../eventos/eventos.js';
import { ehPersistente } from '../armazenamento.js';
import * as progresso from '../progresso.js';
import { abrirModal } from './modal.js';
import { spritePersonagem } from './cena.js';
import { botao } from './comum.js';

const URL_SQL_PLANET = 'https://andrebatista.dev.br/sql-planet/';
const URL_CODIGO = 'https://github.com/andreluizfrancabatista/normaliza-ai';

/* ================================================================ início */

export function telaInicio(app) {
  document.title = t('app.titulo');
  delete document.body.dataset.historia;

  const cartoes = app.indice.historias.map((hist) => {
    const total = hist.fases.length;
    const feitas = Object.keys(progresso.concluidas(hist.id)).length;
    const comecou = feitas > 0;
    return h('article', { class: ['cartao-historia', `historia-${hist.id}`] },
      imagem(spritePersonagem(hist.protagonista, 'neutro'), t(`historias.${hist.id}.personagens.${hist.protagonista}`), 'sprite sprite-cartao'),
      h('div', { class: 'cartao-texto' },
        h('h3', {}, t(`historias.${hist.id}.titulo`)),
        h('p', {}, t(`historias.${hist.id}.sinopse`)),
        h('p', { class: 'dim pequeno' }, t('inicio.progresso', { feitas, total })),
        h('progress', { max: String(total), value: String(feitas), 'aria-label': t('inicio.progresso', { feitas, total }) }),
        botao(comecou ? t('inicio.continuar') : t('inicio.comecar'), () => {
          progresso.definirUltimaHistoria(hist.id);
          registrar('historia_escolhida', { historia: hist.id });
          app.ir(`#/${hist.id}`);
        }, { classe: 'btn-primario', foco: `escolher-${hist.id}` })));
  });

  renderizar(app.raiz,
    h('main', { class: 'tela-inicio', id: 'conteudo', tabindex: '-1' },
      h('header', { class: 'capa' },
        imagem('assets/fundos/inicio.png', '', 'capa-fundo'),
        h('div', { class: 'capa-conteudo' },
          h('h1', {}, imagem('assets/logo/logo.png', t('app.titulo'), 'logo')),
          h('p', { class: 'subtitulo' }, t('inicio.subtitulo')))),
      !ehPersistente() && !app.modoTeste ? h('p', { class: 'aviso' }, t('app.semArmazenamento')) : null,
      h('section', { class: 'escolha', 'aria-labelledby': 'titulo-escolha' },
        h('h2', { id: 'titulo-escolha' }, t('inicio.escolha')),
        h('p', { class: 'dim' }, t('inicio.explicacaoEscolha')),
        h('div', { class: 'cartoes' }, cartoes)),
      h('nav', { class: 'menu-inicio', 'aria-label': t('app.titulo') },
        botao(t('inicio.comoJogar'), () => modalLista('menu.comoJogarTitulo', 'menu.comoJogar'), { classe: 'btn-fantasma' }),
        botao(t('inicio.exportar'), () => modalExportar(), { classe: 'btn-fantasma' }),
        botao(t('inicio.importar'), () => modalImportar(app), { classe: 'btn-fantasma' }),
        botao(t('inicio.reiniciar'), () => modalReiniciar(app), { classe: 'btn-fantasma' }),
        botao(t('inicio.sobre'), () => modalSobre(), { classe: 'btn-fantasma' })),
      h('footer', { class: 'rodape' },
        h('p', { class: 'dim pequeno' }, t('inicio.rodape'), ' ',
          h('a', { href: URL_SQL_PLANET }, t('menu.linkSqlPlanet')), ' - ',
          h('a', { href: URL_CODIGO }, t('menu.linkCodigo'))))));
}

/* ================================================================== mapa */

export async function telaMapa(app, hist) {
  document.title = `${t(`historias.${hist.id}.titulo`)} - ${t('app.titulo')}`;
  document.body.dataset.historia = hist.id;
  const fases = await Promise.all(hist.fases.map((n) => app.carregarFase(hist.id, n)));
  const bonus = hist.fases.filter((n) => app.ehBonus(hist, n));

  const itens = fases.map((f, i) => {
    const n = hist.fases[i];
    const tx = textosFase(f);
    const feita = progresso.estaConcluida(hist.id, n);
    const livre = app.modoTeste || progresso.desbloqueada(hist.id, n, hist.fases, bonus);
    const ehBonus = bonus.includes(n);
    const estado = feita ? 'concluida' : livre ? 'disponivel' : 'bloqueada';
    const rotuloEstado = t(`mapa.${estado}`);
    return h('li', { class: ['cartao-fase', `estado-${estado}`, ehBonus ? 'fase-bonus' : ''] },
      h('div', { class: 'fase-numero' }, ehBonus ? icone('bonus', t('mapa.bonus')) : String(Number(n))),
      h('div', { class: 'fase-texto' },
        h('p', { class: 'dim pequeno' },
          ehBonus ? `${t('mapa.bonus')} - ${t('mapa.conteudoExtra')}` : t(`mapa.conceitos.${f.conceito}`)),
        h('h3', {}, tx.titulo),
        h('p', { class: 'pequeno' }, livre ? tx.resumo : (ehBonus ? t('mapa.bonusBloqueado') : t('mapa.bloqueadaDica')))),
      h('div', { class: 'fase-acao' },
        feita ? icone('sucesso', rotuloEstado) : !livre ? icone('cadeado', rotuloEstado) : null,
        livre ? botao(feita ? t('mapa.jogarDeNovo') : t('mapa.jogar'), () => app.ir(`#/${hist.id}/${n}`), {
          classe: feita ? 'btn-fantasma' : 'btn-primario', foco: `fase-${n}`,
          rotulo: `${feita ? t('mapa.jogarDeNovo') : t('mapa.jogar')}: ${tx.titulo}`
        }) : h('span', { class: 'sr-only' }, rotuloEstado)));
  });

  renderizar(app.raiz,
    h('header', { class: 'barra-fase barra-mapa' },
      botao(`← ${t('mapa.trocarHistoria')}`, () => app.ir('#/'), { classe: 'btn-fantasma' }),
      h('div', { class: 'barra-titulo' }, h('h1', {}, t(`historias.${hist.id}.titulo`)))),
    h('main', { class: 'tela-mapa', id: 'conteudo', tabindex: '-1' },
      h('div', { class: 'mapa-capa' }, imagem(hist.fundos.mapa, '', 'capa-fundo')),
      h('ol', { class: 'lista-fases' }, itens)));
}

/* ================================================================= final */

export function telaFinal(app, hist) {
  document.body.dataset.historia = hist.id;
  document.title = `${t(`historias.${hist.id}.final.titulo`)} - ${t('app.titulo')}`;
  const tot = progresso.totais(hist.id);
  const outra = app.indice.historias.find((x) => x.id !== hist.id);
  renderizar(app.raiz,
    h('main', { class: 'tela-final', id: 'conteudo', tabindex: '-1' },
      h('div', { class: 'final-cena' },
        imagem(hist.fundos.final, '', 'capa-fundo'),
        imagem(spritePersonagem(hist.protagonista, 'comemorando'), t(`historias.${hist.id}.personagens.${hist.protagonista}`), 'sprite sprite-final')),
      h('h1', {}, t(`historias.${hist.id}.final.titulo`)),
      h('p', { class: 'destaque' }, t(`historias.${hist.id}.final.texto`)),
      h('ul', { class: 'estatisticas' },
        h('li', {}, t('final.tempo', { min: Math.max(1, Math.round(tot.tempoMs / 60000)) })),
        h('li', {}, t('final.tentativas', { n: tot.tentativas })),
        h('li', {}, t('final.dicas', { n: tot.dicas }))),
      h('p', {}, t('final.bonus')),
      h('p', {}, t('final.sqlPlanet'), ' ', h('a', { href: URL_SQL_PLANET }, 'SQL Planet')),
      h('div', { class: 'acoes' },
        botao(t('final.verMapa'), () => app.ir(`#/${hist.id}`), { classe: 'btn-primario', foco: 'mapa' }),
        outra ? botao(t('final.outraHistoria'), () => app.ir(`#/${outra.id}`), { classe: 'btn-fantasma' }) : null)));
}

/* ================================================================ menus */

function modalLista(chaveTitulo, chaveLista) {
  abrirModal({ titulo: t(chaveTitulo), conteudo: h('ol', {}, tLista(chaveLista).map((x) => h('li', {}, x))) });
}

function modalSobre() {
  abrirModal({
    titulo: t('menu.sobreTitulo'),
    conteudo: [
      ...tLista('menu.sobre').map((x) => h('p', {}, x)),
      h('p', {}, h('a', { href: URL_SQL_PLANET }, t('menu.linkSqlPlanet')), ' - ', h('a', { href: URL_CODIGO }, t('menu.linkCodigo')))
    ]
  });
}

function modalExportar() {
  const codigo = progresso.exportarCodigo();
  registrar('progresso_exportado');
  const area = h('textarea', { class: 'codigo', readonly: true, rows: '5', 'aria-label': t('menu.importarCampo') }, codigo);
  abrirModal({
    titulo: t('menu.exportarTitulo'),
    conteudo: [h('p', {}, t('menu.exportarTexto')), area],
    acoes: [
      { texto: t('comum.fechar') },
      {
        texto: t('comum.copiar'), classe: 'btn-primario', fecha: false,
        aoClicar: async (dlg) => {
          area.select();
          try { await navigator.clipboard.writeText(codigo); } catch (e) { document.execCommand && document.execCommand('copy'); }
          dlg.querySelector('.btn-primario').textContent = t('comum.copiado');
        }
      }
    ]
  });
  area.select();
}

function modalImportar(app) {
  const area = h('textarea', { class: 'codigo', rows: '5', 'aria-label': t('menu.importarCampo'), placeholder: 'NA1....' });
  const erro = h('p', { class: 'erro', role: 'alert' });
  abrirModal({
    titulo: t('menu.importarTitulo'),
    conteudo: [h('p', {}, t('menu.importarTexto')), h('label', { class: 'sr-only' }, t('menu.importarCampo')), area, erro],
    acoes: [
      { texto: t('comum.cancelar') },
      {
        texto: t('menu.importarBotao'), classe: 'btn-primario',
        aoClicar: () => {
          try {
            progresso.importarCodigo(area.value);
          } catch (e) {
            erro.textContent = t('menu.codigoInvalido');
            return false;
          }
          registrar('progresso_importado');
          anunciar(t('menu.importado'));
          app.recarregar();
          return true;
        }
      }
    ]
  });
}

function modalReiniciar(app) {
  const opcoes = [
    ...app.indice.historias.map((hist) => ({
      texto: t('menu.reiniciarHistoria', { historia: t(`historias.${hist.id}.titulo`) }), classe: 'btn-perigo',
      aoClicar: () => { progresso.reiniciar(hist.id); registrar('progresso_reiniciado', { historia: hist.id }); anunciar(t('menu.reiniciado')); app.recarregar(); }
    })),
    {
      texto: t('menu.reiniciarTudo'), classe: 'btn-perigo',
      aoClicar: () => { progresso.reiniciar(); registrar('progresso_reiniciado', { historia: null }); anunciar(t('menu.reiniciado')); app.recarregar(); }
    }
  ];
  abrirModal({
    titulo: t('menu.reiniciarTitulo'),
    conteudo: h('p', {}, t('menu.reiniciarTexto')),
    acoes: [{ texto: t('comum.cancelar') }, ...opcoes]
  });
}
