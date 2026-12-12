# Componentes de terceiros

O Normaliza Aí não usa bibliotecas JavaScript nem pacotes npm em produção: todo o código em `public/` foi escrito
para o projeto e está sob a [licença MIT](LICENSE). Os componentes de terceiros são estes:

| Componente | Onde | Licença | Recebe dados de quem joga? |
|---|---|---|---|
| Fonte Chakra Petch | `public/fonts/` (servida pelo próprio jogo) | SIL Open Font License 1.1 ([texto](public/fonts/OFL-chakra-petch.txt)) | Não |
| Fonte Atkinson Hyperlegible | `public/fonts/` (servida pelo próprio jogo) | SIL Open Font License 1.1 ([texto](public/fonts/OFL-atkinson-hyperlegible.txt)) | Não |
| Fonte JetBrains Mono | `public/fonts/` (servida pelo próprio jogo) | SIL Open Font License 1.1 ([texto](public/fonts/OFL-jetbrains-mono.txt)) | Não |
| Nginx (imagem Docker `nginx:alpine`) | servidor web do container | BSD-2-Clause | Recebe as requisições HTTP normais de qualquer site (IP, navegador); os logs ficam na VPS do autor |
| Umami (instância própria em stats.andrebatista.dev.br) | não faz parte deste repositório; o jogo só carrega o script depois do aceite | MIT | Sim, só depois do aceite: páginas visitadas, eventos do jogo, navegador, sistema, tamanho de tela, idioma e país (o IP é usado para estimar o país e não é guardado) |

Ferramentas usadas só no desenvolvimento (não vão para o servidor): Node.js (testes), Python com Pillow
(`tools/`), Playwright (testes de interface, não versionado).

**Arte:** personagens, retratos, cenários, ícones e logo foram gerados com o Gemini (Google), a partir de prompts
do autor, e ajustados com `tools/ajustar-arte.py`.

**Código e documentação:** escritos com o apoio do Claude (Anthropic), sob especificação e revisão do autor.
