/*
 * Normaliza Aí - configuração do Umami (estatísticas de acesso).
 *
 * 1. No painel do Umami (https://stats.andrebatista.dev.br), crie um site
 *    "Normaliza Aí" com o domínio andrebatista.dev.br.
 * 2. Copie o "Website ID" e cole abaixo, no lugar de COLOQUE-AQUI-O-WEBSITE-ID.
 *
 * Enquanto o placeholder estiver aqui, nada é carregado nem enviado.
 */
export const CONFIG_UMAMI = {
  websiteId: 'COLOQUE-AQUI-O-WEBSITE-ID',
  scriptUrl: 'https://stats.andrebatista.dev.br/script.js',
  // só conta acessos vindos deste domínio (testes locais não entram nas estatísticas)
  domains: 'andrebatista.dev.br'
};
