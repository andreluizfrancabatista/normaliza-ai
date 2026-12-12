/*
 * Adaptador do Umami (estatísticas de uso, sem dados pessoais).
 *
 * Carrega o script do Umami (configuração em js/analytics-config.js) e envia
 * apenas estes eventos:
 *   historia_escolhida { historia }
 *   fase_iniciada      { historia, fase }
 *   fase_concluida     { historia, fase, minutos, tentativas, dicas }
 *   erro_validacao     { historia, fase, etapa, tipo }
 *   jogo_concluido     { historia, minutos }
 * Nada do que o aluno digita (nomes de tabelas etc.) é enviado.
 *
 * Só é criado depois que a pessoa aceita as estatísticas (js/consentimento.js).
 * Se ela mudar de ideia, podeEnviar() passa a devolver false e nada mais sai.
 */
const PLACEHOLDER = 'COLOQUE-AQUI-O-WEBSITE-ID';

export function criarAdaptadorUmami(config, podeEnviar = () => true) {
  if (!config || !config.websiteId || config.websiteId === PLACEHOLDER) return null;

  const s = document.createElement('script');
  s.defer = true;
  s.src = config.scriptUrl;
  s.setAttribute('data-website-id', config.websiteId);
  if (config.domains) s.setAttribute('data-domains', config.domains);
  s.setAttribute('data-do-not-track', 'true');   // respeita o "não rastrear" do navegador
  s.setAttribute('data-exclude-search', 'true'); // não envia parâmetros da URL (?fase=...)
  document.head.appendChild(s);

  const pendentes = [];
  const enviar = (nome, dados) => {
    if (!podeEnviar()) return;
    if (window.umami && typeof window.umami.track === 'function') {
      try { window.umami.track(nome, dados); } catch (e) { /* ignora */ }
    } else if (pendentes.length < 50) {
      pendentes.push([nome, dados]);
    }
  };
  s.addEventListener('load', () => {
    while (pendentes.length) enviar(...pendentes.shift());
  });

  const minutos = (ms) => Math.max(1, Math.round((ms || 0) / 60000));

  return ({ tipo, dados }) => {
    switch (tipo) {
      case 'historia_escolhida':
        enviar('historia_escolhida', { historia: dados.historia });
        break;
      case 'fase_iniciada':
        enviar('fase_iniciada', { historia: dados.historia, fase: dados.fase });
        break;
      case 'tentativa':
        if (!dados.correta) {
          enviar('erro_validacao', { historia: dados.historia, fase: dados.fase, etapa: dados.etapa, tipo: dados.tipoErro });
        }
        break;
      case 'fase_concluida':
        enviar('fase_concluida', {
          historia: dados.historia, fase: dados.fase, minutos: minutos(dados.tempoMs),
          tentativas: dados.tentativas, dicas: dados.dicas
        });
        break;
      case 'historia_concluida':
        enviar('jogo_concluido', { historia: dados.historia, minutos: minutos(dados.tempoMs) });
        break;
      default:
        break;
    }
  };
}
