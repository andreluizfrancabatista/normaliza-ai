/*
 * Normaliza Aí - camada de eventos do jogador.
 *
 * O jogo NÃO fala direto com o Umami nem com nenhum servidor: ele só chama
 * registrar(tipo, dados). Cada adaptador decide o que fazer com o evento.
 *
 * Adaptadores de hoje:
 *   - adaptador-local.js : guarda os últimos eventos no navegador;
 *   - adaptador-umami.js : envia ao Umami só os eventos agregados de uso.
 * Amanhã (painel do professor): um adaptador HTTP que envia os eventos a uma
 * API, sem mudar nada no resto do jogo. Veja adaptador-http.exemplo.js.
 *
 * Formato de um evento:
 *   { tipo, dados, em: ISO-8601, sessao, idioma }
 *
 * Tipos emitidos pelo jogo:
 *   historia_escolhida  { historia }
 *   fase_iniciada       { historia, fase, retomada }
 *   tentativa           { historia, fase, etapa, correta, tipoErro, erros }
 *   dica_usada          { historia, fase, numero }
 *   fase_concluida      { historia, fase, tempoMs, tentativas, dicas, forma }
 *   historia_concluida  { historia, tempoMs, tentativas, dicas }
 *   fase_reiniciada     { historia, fase }
 *   progresso_exportado {}, progresso_importado {}, progresso_reiniciado { historia }
 */
const adaptadores = [];
const contexto = {};
let ligado = true;

export function adicionarAdaptador(fn) {
  if (typeof fn === 'function') adaptadores.push(fn);
}

/** Dados que vão em todo evento (ex.: sessão, idioma; no futuro, turma e aluno). */
export function definirContexto(dados) {
  Object.assign(contexto, dados);
}

/** Desliga o envio (modo de teste). */
export function desligar() {
  ligado = false;
}

export function registrar(tipo, dados = {}) {
  if (!ligado) return;
  const evento = { tipo, dados, em: new Date().toISOString(), ...contexto };
  for (const a of adaptadores) {
    try { a(evento); } catch (e) { /* um adaptador com problema não derruba o jogo */ }
  }
}

/** Identificador aleatório da sessão (não identifica a pessoa). */
export function novaSessao() {
  try { return crypto.randomUUID(); } catch (e) { return Math.random().toString(36).slice(2); }
}
