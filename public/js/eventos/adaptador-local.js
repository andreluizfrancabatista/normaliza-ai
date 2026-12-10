/*
 * Adaptador local: guarda os últimos eventos no navegador
 * (chave "normaliza-ai:eventos"). Útil para depuração e, no futuro, para
 * reenviar ao painel do professor o que aconteceu enquanto estava offline.
 */
import { ler, gravar } from '../armazenamento.js';

const CHAVE = 'eventos';

export function criarAdaptadorLocal({ maximo = 500 } = {}) {
  return (evento) => {
    const lista = ler(CHAVE, []);
    lista.push(evento);
    if (lista.length > maximo) lista.splice(0, lista.length - maximo);
    gravar(CHAVE, lista);
  };
}

export function lerEventosLocais() {
  return ler(CHAVE, []);
}
