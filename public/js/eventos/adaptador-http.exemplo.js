/*
 * EXEMPLO (não é carregado pelo jogo): adaptador para o futuro painel do professor.
 *
 * Para usar:
 *  1. crie uma API que receba POST /eventos com um array JSON de eventos;
 *  2. renomeie este arquivo para adaptador-http.js;
 *  3. em js/app.js, junto aos outros adaptadores:
 *       import { criarAdaptadorHttp } from './eventos/adaptador-http.js';
 *       adicionarAdaptador(criarAdaptadorHttp({ url: 'https://.../eventos' }));
 *  4. informe a turma/aluno no contexto (ex.: após uma tela de login):
 *       definirContexto({ turma: 'BD-2027-1', aluno: 'codigo-do-aluno' });
 *
 * Os eventos são agrupados e enviados a cada poucos segundos e quando a aba
 * é fechada (navigator.sendBeacon).
 */
export function criarAdaptadorHttp({ url, intervaloMs = 5000 }) {
  const fila = [];
  const enviar = () => {
    if (!fila.length) return;
    const lote = fila.splice(0, fila.length);
    const corpo = JSON.stringify(lote);
    if (!navigator.sendBeacon || !navigator.sendBeacon(url, new Blob([corpo], { type: 'application/json' }))) {
      fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: corpo, keepalive: true })
        .catch(() => fila.unshift(...lote));
    }
  };
  setInterval(enviar, intervaloMs);
  addEventListener('pagehide', enviar);
  return (evento) => { fila.push(evento); };
}
