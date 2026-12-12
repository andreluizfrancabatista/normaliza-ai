# Normaliza Aí - guia de desenvolvimento

Documentação técnica: arquitetura, fases, motor de validação, testes e deploy. Para professores, veja o
[README](README.md). Para a lista de arte, veja o [SPRITES.md](SPRITES.md).

Jogo educacional de normalização de bancos de dados relacionais (anomalias, dependências funcionais, 1FN, 2FN,
3FN e FNBC bônus). Duas histórias com a mesma progressão pedagógica: **O Detetive** e **O Engenheiro da
Colônia**, com 11 fases cada (10 + 1 bônus).

| Fase | Conceito | Etapas |
|---|---|---|
| 1-2 | Anomalias | `anomalias` |
| 3-4 | 1FN (composto, multivalorado, grupo repetido) | `atomizacao`, `dependencias`, `decomposicao` (alvo 1FN) |
| 5 | Dependências funcionais | `dependencias` |
| 6-7 | 2FN | `dependencias`, `decomposicao` (alvo 2FN) |
| 8-9 | 3FN | `dependencias`, `decomposicao` (alvo 3FN) |
| 10 | Desafio integrado | `atomizacao`, `dependencias`, `decomposicao` (alvo 3FN) |
| 11 | Bônus FNBC | `dependencias`, `decomposicao` (alvo FNBC, sem exigir preservação) |

## Arquitetura e stack

- **HTML, CSS e JavaScript puros, com módulos ES**, sem framework e **sem etapa de build**
  (mesmo princípio do SQL Planet). O que está em `public/` é exatamente o que vai para o servidor.
- **Sem backend.** Validação, progresso e eventos rodam no navegador. O servidor só entrega arquivos estáticos
  (`nginx:alpine` num container).
- **Caminhos relativos** em tudo (assets, `fetch` das fases e dos textos) e rotas no **hash**
  (`#/detetive/06`). Por isso o jogo funciona em qualquer subcaminho, como `/normaliza-ai/`, sem configurar
  base path.
- **Motor de validação puro** em `public/js/motor/`: não usa DOM e roda igual no navegador e no Node.
- **Testes** com o `node:test`, que já vem no Node 18+. O projeto não tem nenhuma dependência npm.

```
public/                          tudo o que é servido
  index.html                     casca vazia: os textos vêm do i18n
  css/style.css                  estilos e temas (detetive, engenheiro)
  i18n/pt-BR.json                TODOS os textos da interface
  fases/indice.json              histórias, personagens, fundos e ordem das fases
  fases/detetive/01.json ...     uma fase por arquivo (dados + textos)
  fases/engenheiro/01.json ...
  js/
    app.js                       entrada: carrega idioma e fases, rotas, adaptadores de eventos
    i18n.js                      t('chave', {params}), textos das fases por idioma
    armazenamento.js             localStorage com try/catch e fallback em memória; código de exportação
    progresso.js                 progresso por história, rascunhos, desbloqueio
    analytics-config.js          configuração do Umami (website-id)
    eventos/
      eventos.js                 camada de eventos (registrar, adaptadores, contexto)
      adaptador-local.js         guarda os últimos 500 eventos no navegador
      adaptador-umami.js         envia ao Umami só os eventos agregados
      adaptador-http.exemplo.js  modelo para o futuro painel do professor (não é carregado)
    motor/                       PURO (sem DOM)
      df.js                      fecho, implicação, equivalência, cobertura mínima, chaves candidatas, projeção
      formas-normais.js          2FN, 3FN, FNBC de uma tabela
      decomposicao.js            chase (junção sem perda), preservação de DFs, junção da amostra
      fase.js                    atomização: universo atômico e linhas atômicas da fase
      validador.js               valida cada etapa e devolve erros tipados
      sql.js                     gera CREATE TABLE
    ui/
      dom.js                     h() para criar elementos, renderizar() preservando o foco, anunciar()
      arrastar.js                arrastar e soltar com Pointer Events (mouse, caneta, toque)
      modal.js                   janelas com <dialog>
      cena.js                    fundo, sprites e caixa de diálogo
      comum.js                   tabela de dados, feedback, botões
      telas.js                   início, mapa, final, menus (exportar, importar, reiniciar, sobre)
      tela-fase.js               tela da fase e conclusão
      etapa-*.js                 uma etapa por arquivo
  assets/                        arte (ver SPRITES.md)
  fonts/                         Chakra Petch, Atkinson Hyperlegible, JetBrains Mono (SIL OFL)
tests/
  motor.test.js                  casos clássicos de livro-texto
  fases.test.js                  valida TODAS as fases do índice
  solucoes/<historia>/NN.json    respostas certas e erradas (com o erro esperado) de cada fase
tools/
  ajustar-arte.py                encaixa a arte nos tamanhos do jogo (tira fundo magenta, não distorce)
  gerar-placeholders.py          recria os placeholders que faltarem (não sobrescreve arte)
  formatar-json.py               formata arquivos de fase (uma linha de dados por linha)
deploy/nginx-host-snippet.conf   blocos para o Nginx do host
Dockerfile, nginx.conf, docker-compose.yml, .dockerignore
```

## Rodar localmente

```bash
npm test           # roda os testes (Node 18 ou mais novo; não precisa de npm install)
npm run dev        # serve public/ em http://localhost:8080 (ou: cd public && python3 -m http.server 8080)
```

Abrir o `index.html` direto do disco (`file://`) não funciona, porque o jogo usa módulos ES e `fetch`.

### Modo de teste

Acrescente `?fase=<historia>-<NN>` ao endereço para abrir direto numa fase, com todas as fases liberadas:

```
http://localhost:8080/?fase=detetive-06
http://localhost:8080/?fase=engenheiro-10
```

Nesse modo nada é salvo no navegador e nenhum evento é registrado (nem enviado ao Umami).

## Testes

```bash
npm test
```

- `tests/motor.test.js`: fecho, equivalência, cobertura mínima, chaves candidatas, projeção, 2FN/3FN/FNBC,
  chase (incluindo o exemplo clássico de 5 atributos), preservação, junção da amostra, SQL e os validadores.
- `tests/fases.test.js`: para **cada fase de `indice.json`** verifica:
  - campos obrigatórios, textos em pt-BR, personagens e expressões existentes, ausência de travessão;
  - DFs usando só atributos existentes e **linhas de exemplo que respeitam as DFs**;
  - respostas das anomalias apontando para linhas e colunas que existem;
  - que a tabela original **não** está na forma alvo (a fase tem o que ensinar);
  - que a fase **tem solução** (síntese automática da 3FN passa no validador);
  - que as soluções corretas de `tests/solucoes` passam e que cada resposta errada falha **com o tipo de
    erro esperado**, e que todo tipo de erro tem texto no `pt-BR.json`.

Rode os testes antes de cada commit. Ao criar uma fase nova, o teste já a inclui automaticamente.

## Formato dos arquivos de fase

Cada fase é um JSON em `public/fases/<historia>/<NN>.json`. Exemplo completo (2FN):

```json
{
  "id": "detetive-06",
  "historia": "detetive",
  "numero": 6,
  "conceito": "2FN",
  "etapas": ["dependencias", "decomposicao"],
  "formaAlvo": "2FN",
  "tabela": {
    "nome": "interrogatorio",
    "colunas": [
      {"id": "id_suspeito", "tipo": "inteiro"},
      {"id": "num_caso", "tipo": "inteiro"},
      {"id": "nome_suspeito", "tipo": "texto"},
      {"id": "apelido", "tipo": "texto"},
      {"id": "duracao_min", "tipo": "inteiro"}
    ]
  },
  "dependencias": [
    {"de": ["id_suspeito"], "para": ["nome_suspeito", "apelido"]},
    {"de": ["id_suspeito", "num_caso"], "para": ["duracao_min"]}
  ],
  "linhas": [
    {"id_suspeito": 1, "num_caso": 12, "nome_suspeito": "Bento Vidal", "apelido": "Bentão", "duracao_min": 40}
  ],
  "textos": {
    "pt-BR": {
      "titulo": "Pista 6: O apelido que dependia de meia chave",
      "resumo": "Uma linha para o cartão do mapa.",
      "missao": "Leve a tabela de interrogatórios para a 2FN.",
      "falas": [{"quem": "tito", "expressao": "neutro", "texto": "..."}],
      "regras": ["Cada suspeito tem um ID único, um nome e um apelido.", "..."],
      "dicas": ["dica 1 (leve)", "dica 2", "dica 3 (quase a resposta)"],
      "conclusao": [{"quem": "lupa", "expressao": "comemorando", "texto": "..."}]
    }
  }
}
```

### Campos

| Campo | Obrigatório | Descrição |
|---|---|---|
| `id` | sim | `<historia>-<NN>`, igual ao nome do arquivo |
| `historia`, `numero` | sim | história e número da fase |
| `conceito` | sim | rótulo do mapa: `anomalias`, `1FN`, `DF`, `2FN`, `3FN`, `integrado` ou `FNBC` (textos em `mapa.conceitos` do i18n) |
| `etapas` | sim | lista, em ordem, entre `anomalias`, `atomizacao`, `dependencias`, `decomposicao` |
| `formaAlvo` | com `decomposicao` | `1FN`, `2FN`, `3FN` ou `FNBC` |
| `exigirPreservacao` | não | padrão `true`; use `false` na FNBC quando a decomposição precisar perder uma DF |
| `bonus` | não | `true` para fase bônus (só libera depois de todas as fases normais) |
| `tabela.nome` | sim | nome da tabela original |
| `tabela.colunas` | sim | `[{ "id", "tipo" }]`; tipos: `inteiro`, `texto`, `data`, `hora`, `decimal` (usados no CREATE TABLE) |
| `atomizacao` | com `atomizacao` | ver abaixo |
| `dependencias` | com `dependencias` ou `decomposicao` | DFs **do universo atômico**: `{ "de": [...], "para": [...] }` |
| `linhas` | sim | linhas de exemplo; devem respeitar as DFs (o teste confere) |
| `anomalias` | com `anomalias` | perguntas; ver abaixo |
| `textos.<idioma>` | sim | `titulo`, `resumo`, `missao`, `falas`, `regras`, `dicas` (1 a 3), `conclusao`; e `anomalias` quando houver |

**Falas:** `quem` é o id de um personagem da história em `indice.json` e `expressao` precisa estar na lista de
expressões dele (há um sprite para cada uma).

### Atomização (1FN)

```json
"atomizacao": {
  "compostos":      [{"coluna": "endereco", "partes": [{"id": "rua", "tipo": "texto"}, {"id": "numero", "tipo": "inteiro"}]}],
  "multivalorados": [{"coluna": "telefones", "vira": {"id": "telefone", "tipo": "texto"}}],
  "gruposRepetidos": [{
    "colunas": [["testemunha1", "relato1"], ["testemunha2", "relato2"]],
    "viram":   [{"id": "testemunha", "tipo": "texto"}, {"id": "relato", "tipo": "texto"}]
  }]
}
```

Nas `linhas`, o valor de uma coluna composta é um objeto (`{"rua": "...", "numero": 10}`) e o de uma coluna
multivalorada é uma lista (`["3271-1111", "99999-0001"]`). O motor gera sozinho o universo atômico (as partes
viram colunas) e as linhas atômicas (cada valor da lista e cada repetição do grupo viram uma linha).

### Anomalias

```json
"anomalias": [
  {"id": "q1", "tipo": "atualizacao", "selecao": "celulas", "esperado": [[0, "endereco_suspeito"], [2, "endereco_suspeito"]]},
  {"id": "q2", "tipo": "exclusao",    "selecao": "linhas",  "esperado": [4]},
  {"id": "q3", "tipo": "insercao",    "selecao": "colunas", "esperado": ["num_registro", "hospede"]}
]
```

`tipo`: `insercao`, `atualizacao` ou `exclusao`. `selecao`: `celulas` (pares `[linha, coluna]`), `linhas`
(índices) ou `colunas` (ids). **Linhas contam a partir de 0 no arquivo** (na tela aparecem a partir de 1).
Os textos ficam em `textos.<idioma>.anomalias.<id>`: `{ "pergunta", "explicacao" }`.

### Como criar uma fase nova

1. Copie uma fase parecida, por exemplo `public/fases/detetive/08.json`, para `public/fases/detetive/12.json`.
2. Ajuste `id`, `numero`, a tabela, as DFs, as linhas e os textos. Garanta que as **regras de negócio** em
   texto permitam deduzir exatamente as DFs declaradas.
3. Acrescente `"12"` à lista `fases` da história em `public/fases/indice.json` (a ordem da lista é a ordem do jogo).
4. Crie `tests/solucoes/detetive/12.json` com pelo menos uma solução certa e alguns erros típicos:
   ```json
   {
     "dependencias": [[{"de": ["a"], "para": ["b"]}]],
     "decomposicoes": [{"tabelas": [{"nome": "t", "atributos": ["a", "b"], "pk": ["a"], "fks": []}]}],
     "erradas": [{"etapa": "decomposicao", "erro": "fn3_transitiva", "resposta": {"tabelas": ["..."]}}]
   }
   ```
5. Rode `npm test` e jogue a fase com `?fase=detetive-12`.
6. Opcional: `python3 tools/formatar-json.py public/fases/detetive/12.json` deixa o arquivo com uma linha de
   dados por linha.

## Como funciona o motor de validação

Representação: atributo = string; DF = `{ de: [...], para: [...] }`; tabela = lista de atributos.

- **Fecho** `X+` (`df.js`): aplica as DFs até não mudar mais.
- **Equivalência** (etapa de DFs): `F` e `G` são equivalentes se cada DF de `G` é implicada por `F` (fecho do
  lado esquerdo contém o direito) e vice-versa. Por isso a resposta do aluno não precisa bater com a lista
  literal. Para cada DF falsa, o validador procura duas linhas de exemplo que a contradizem; para DF
  faltando, aponta o atributo da **cobertura mínima** de `F` que `G` não implica.
- **Cobertura mínima:** separa os lados direitos, remove atributos estranhos à esquerda e DFs redundantes.
- **Chaves candidatas:** enumera subconjuntos em ordem de tamanho e guarda as superchaves mínimas. Para
  `X` contido na tabela `R`, o fecho na projeção de `F` sobre `R` é `X+ ∩ R`, então não é preciso projetar.
  É exponencial, mas as tabelas do jogo têm no máximo cerca de 12 atributos.
- **Formas normais** (`formas-normais.js`): para cada subconjunto `X` de `R` que não é superchave e cada
  `A` em `X+ ∩ R` fora de `X`: viola a FNBC; se `A` não é primo, viola a 3FN; se além disso `X` é parte
  própria de uma chave, viola a 2FN. O validador mostra primeiro a violação mais básica (parcial antes de
  transitiva).
- **Junção sem perda** (`decomposicao.js`): teste do **chase** no tableau (uma linha por tabela, símbolo
  distinto `a` nas colunas da tabela). Se alguma linha vira toda `a`, a junção é sem perda.
- **Preservação de DFs:** para cada `X → Y` da cobertura mínima, `Z := X` e repete
  `Z := Z ∪ ((Z ∩ R)+ ∩ R)` para cada tabela `R`; se `Y` não cabe em `Z`, a DF se perdeu.
- **Chaves:** a PK de cada tabela tem de ser superchave e mínima. Cada FK precisa ter exatamente os atributos
  da PK da tabela referenciada; se uma tabela contém a PK de outra e não declara a FK, é erro
  (quando as duas têm a mesma PK, basta uma FK em qualquer sentido).
- **Ordem das checagens** em `validarDecomposicao`: estrutura e nomes → todo atributo usado → PKs → tabela
  contida em outra → forma normal → junção sem perda → preservação → FKs.

Tipos de erro (chaves em `erros.*` do `pt-BR.json`): `anomalia_tipo`, `anomalia_faltando`, `anomalia_sobrando`,
`fn1_composto_faltando`, `fn1_multivalorado_faltando`, `fn1_grupo_faltando`, `fn1_marcacao_errada`,
`df_nenhuma`, `df_vazia`, `df_trivial`, `df_falsa`, `df_falsa_dados`, `df_faltando`, `nenhuma_tabela`,
`nome_invalido`, `nome_repetido`, `tabela_vazia`, `atributo_faltando`, `pk_ausente`, `pk_nao_identifica`,
`pk_nao_minima`, `tabela_contida`, `fn2_parcial`, `fn3_transitiva`, `fnbc`, `juncao_com_perda`,
`dependencia_perdida`, `fk_invalida`, `fk_ausente`.

## i18n: como adicionar o inglês

Nenhum texto da interface está no código: tudo vem de `public/i18n/<idioma>.json` (e o `index.html` é uma
casca vazia). Os textos das fases ficam no bloco `textos` de cada fase.

1. Copie `public/i18n/pt-BR.json` para `public/i18n/en.json` e traduza os valores (mantenha as chaves e os
   `{parametros}`).
2. Em cada fase, acrescente `"en": { ... }` dentro de `textos`, com os mesmos campos de `"pt-BR"`.
   Os nomes de atributos e os dados de exemplo podem continuar em português (são "dados"), ou você pode criar
   fases em inglês com outros nomes.
3. Em `public/js/i18n.js`, acrescente `'en'` à lista `IDIOMAS`.
4. Hoje o idioma é escolhido por `?lang=en`. Para um seletor visível, crie um botão que recarregue com o
   parâmetro, ou guarde a escolha no `localStorage` em `idiomaPreferido()`.
5. Se faltar o texto de uma fase no idioma escolhido, o jogo usa o português.

## Camada de eventos (para o futuro painel do professor)

O jogo nunca fala direto com o Umami ou com um servidor: ele chama `registrar(tipo, dados)` em
`js/eventos/eventos.js`, que repassa o evento a todos os **adaptadores** registrados em `app.js`.

Formato: `{ tipo, dados, em, sessao, idioma }` (mais o que for definido com `definirContexto`).

| Evento | Dados |
|---|---|
| `historia_escolhida` | `historia` |
| `fase_iniciada` | `historia`, `fase`, `retomada` |
| `tentativa` | `historia`, `fase`, `etapa`, `correta`, `tipoErro`, `erros` |
| `dica_usada` | `historia`, `fase`, `numero` |
| `fase_concluida` | `historia`, `fase`, `tempoMs`, `tentativas`, `dicas`, `forma` |
| `historia_concluida` | `historia`, `tempoMs`, `tentativas`, `dicas` |
| `fase_reiniciada` | `historia`, `fase` |
| `progresso_exportado`, `progresso_importado`, `progresso_reiniciado` | - |

Adaptadores atuais:

- **local** (`adaptador-local.js`): guarda os últimos 500 eventos em `localStorage["normaliza-ai:eventos"]`.
  No console do navegador: `NormalizaAi.lerEventosLocais()`.
- **Umami** (`adaptador-umami.js`): ver a próxima seção.

Para plugar o painel do professor sem reescrever o jogo:

1. Crie uma API que receba `POST` com uma lista de eventos em JSON.
2. Renomeie `js/eventos/adaptador-http.exemplo.js` para `adaptador-http.js` e registre em `app.js`:
   `adicionarAdaptador(criarAdaptadorHttp({ url: 'https://andrebatista.dev.br/normaliza-ai-api/eventos' }))`.
3. Depois de uma tela de entrada (código da turma, identificação do aluno), chame
   `definirContexto({ turma, aluno })`: todos os eventos passam a carregar esses campos.

O progresso (`progresso.js`) também é isolado: para sincronizar com um servidor, basta trocar as funções de
`armazenamento.js` ou chamar a API dentro de `progresso.concluir`.

## Estatísticas de uso (Umami)

1. No Umami (https://stats.andrebatista.dev.br), crie um site "Normaliza Aí" com o domínio `andrebatista.dev.br`.
2. Copie o **Website ID** para `websiteId` em **`public/js/analytics-config.js`**, no lugar de
   `COLOQUE-AQUI-O-WEBSITE-ID`.
3. Commit, push e, na VPS, `git pull && docker compose up -d --build`.

Com o placeholder, nada é carregado nem enviado. Só acessos vindos de `andrebatista.dev.br` são contados,
e o modo de teste não envia nada. Nada do que o aluno digita é enviado.

**Consentimento (`js/consentimento.js`):** o script do Umami só é carregado depois que a pessoa clica em
"Aceitar estatísticas" no aviso da primeira visita (ou no menu Privacidade). A escolha fica em
`localStorage["normaliza-ai:consentimento-estatisticas"]` com data, hora e versão da política. Recusar grava
também `umami.disabled`, que o próprio Umami respeita. Se o navegador enviar Do Not Track ou Global Privacy
Control, o aviso nem aparece. Ao mudar a política de privacidade, aumente `VERSAO_POLITICA`: a pergunta volta.
O tracker é carregado com `data-do-not-track` e `data-exclude-search`.

**Privacidade e prazos:** a política (`public/legal/privacidade.pt-BR.html`) promete guardar estatísticas e logs
por até 12 meses. Como cumprir isso na VPS: [docs/legal/retencao-de-dados.md](docs/legal/retencao-de-dados.md).
Plano de incidentes: [docs/legal/plano-de-incidentes.md](docs/legal/plano-de-incidentes.md).

| Evento no Umami | Dados |
|---|---|
| `historia_escolhida` | `historia` |
| `fase_iniciada` | `historia`, `fase` |
| `fase_concluida` | `historia`, `fase`, `minutos`, `tentativas`, `dicas` |
| `erro_validacao` | `historia`, `fase`, `etapa`, `tipo` (tipo de erro, ex.: `fn2_parcial`) |
| `jogo_concluido` | `historia`, `minutos` (ao concluir a fase 10 pela primeira vez) |

O evento `erro_validacao` com o campo `tipo` mostra, no painel do Umami, quais regras os alunos mais violam.

## Sprites

Lista completa, tamanhos e onde cada arquivo aparece: [SPRITES.md](SPRITES.md). Resumo: ilustração em estilo
pixel art, PNG, 1 quadro, em 2x o tamanho de exibição: personagens 256 × 384, retratos 192 × 192, fundos até
1344 de largura, ícones 64 × 64, logo 768 × 256. Para trocar uma imagem, substitua o arquivo com o mesmo nome
(qualquer tamanho, pode ter fundo magenta) e rode `python3 tools/ajustar-arte.py`, que encaixa tudo sem
distorcer. `python3 tools/gerar-placeholders.py` recria só os que faltarem.

## Deploy na VPS (https://andrebatista.dev.br/normaliza-ai/)

O container escuta **só em `127.0.0.1:8092`** (o SQL Planet usa a 8090). O Nginx do host publica em
`/normaliza-ai/` e remove o prefixo.

### Primeira instalação

1. Conferir se a porta 8092 está livre (sem saída = livre):
   ```bash
   ss -ltnp | grep ':8092 '
   ```
   Se estiver ocupada, troque a porta em `docker-compose.yml` (localmente, commit e push) e no `proxy_pass`
   do passo 4.

2. Clonar e subir o container:
   ```bash
   cd /root
   git clone https://github.com/andreluizfrancabatista/normaliza-ai.git
   cd normaliza-ai
   docker compose up -d --build
   curl -sI http://127.0.0.1:8092/ | head -1        # espera: HTTP/1.1 200 OK
   ```

3. Conferir o arquivo do Nginx do host **antes** de editar (fazer backup):
   ```bash
   cp /etc/nginx/sites-available/andrebatista /etc/nginx/sites-available/andrebatista.bak-$(date +%F)
   grep -n "location" /etc/nginx/sites-available/andrebatista
   grep -n "(?!/" /etc/nginx/sites-available/andrebatista          # a regex de cache (perto da linha 47)
   sed -n '40,55p' /etc/nginx/sites-available/andrebatista
   grep -n "sql-planet" /etc/nginx/sites-available/andrebatista    # onde estão os blocos do SQL Planet
   ```

4. Editar `/etc/nginx/sites-available/andrebatista` (`nano`):
   - dentro do `server { ... }` do HTTPS (porta 443), junto aos blocos do `/sql-planet/`, colar os blocos de
     `deploy/nginx-host-snippet.conf`:
     ```nginx
     location = /normaliza-ai {
         return 301 /normaliza-ai/;
     }

     location /normaliza-ai/ {
         proxy_pass http://127.0.0.1:8092/;
         proxy_http_version 1.1;
         proxy_set_header Host $host;
         proxy_set_header X-Real-IP $remote_addr;
         proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
         proxy_set_header X-Forwarded-Proto $scheme;
     }
     ```
   - na regex de cache de arquivos estáticos (perto da linha 47), acrescentar `(?!/normaliza-ai/)` ao lado das
     exceções que já existem. Por exemplo, se hoje estiver
     `location ~* ^(?!/horarios-escolares/)(?!/sql-planet/).*\.(css|js|png|...)$`, fica
     `location ~* ^(?!/horarios-escolares/)(?!/sql-planet/)(?!/normaliza-ai/).*\.(css|js|png|...)$`.
     Sem essa exceção, o Nginx do host tenta servir os `.js`, `.css` e `.png` do jogo do próprio disco e eles
     dão 404.

5. Testar e recarregar:
   ```bash
   nginx -t && systemctl reload nginx
   curl -sI https://andrebatista.dev.br/normaliza-ai/ | head -1             # 200
   curl -sI https://andrebatista.dev.br/normaliza-ai/js/app.js | head -1     # 200 (se der 404, falta a exceção da regex)
   curl -sI https://andrebatista.dev.br/normaliza-ai/fases/indice.json | head -1
   ```

### Atualizações

Edite localmente, rode `npm test`, faça commit e push. Na VPS:

```bash
cd /root/normaliza-ai && git pull && docker compose up -d --build
```

Não edite arquivos do projeto diretamente na VPS: o `git pull` seguinte pode dar conflito.

### Comandos úteis

```bash
docker compose ps                     # estado do container (healthy)
docker compose logs --tail 50         # logs do Nginx do container
docker image prune -f                 # limpa imagens antigas depois de várias atualizações
```

Regra do projeto: o `docker-compose.yml` **não** usa a chave `version`.
