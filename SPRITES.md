# Normaliza Aí - lista de sprites e arte

Tudo o que precisa ser desenhado para o jogo. Todos os arquivos abaixo já têm arte definitiva. Para trocar uma imagem, basta **substituir o arquivo com o
mesmo nome** e rodar `tools/ajustar-arte.py` (veja abaixo). Não é preciso mexer em código.

## Estilo: ilustração em estilo pixel art, em alta resolução

- A arte atual foi gerada como **ilustração com cara de pixel art**, com bordas suavizadas, e não como pixel art
  de baixa resolução. Por isso o jogo usa as imagens em **2x o tamanho de exibição** (nítidas em telas de alta
  densidade) e as reduz com suavização normal, não com `pixelated`.
- **Formato:** PNG de 32 bits com **fundo transparente** (exceto os fundos de cenário, que são opacos).
- **Sem animação por quadros:** todos os arquivos têm **1 quadro**. O leve movimento de "respiração" dos
  personagens é feito pelo CSS.
- **Enquadramento dos personagens:** corpo inteiro, pés na borda de baixo, olhando levemente para a direita
  (o diálogo fica à direita do personagem).
- **Paleta:** Detetive em noir e sépia com âmbar `#e8b04b`; Engenheiro em azuis escuros com ciano `#4fd6c8`.

## Como substituir uma imagem

1. Coloque a imagem nova na pasta certa, **com o mesmo nome**. O tamanho pode ser qualquer um: pode vir do
   ChatGPT, do Gemini ou de um editor, inclusive com fundo magenta `#FF00FF` em vez de transparência.
2. Rode o ajuste automático (requer `pip install pillow`):
   ```bash
   python3 tools/ajustar-arte.py
   ```
   Ele recorta, tira o fundo magenta e o contorno rosado das bordas e encaixa cada imagem no tamanho da tabela
   abaixo **sem distorcer**: personagens e retratos com a mesma escala para todos e alinhados embaixo; ícones e
   logo centralizados; fundos sem faixas pretas, reduzidos e comprimidos. Rodar de novo não estraga nada.
3. Commit, push e, na VPS, `git pull && docker compose up -d --build`.

Se apagar um arquivo por engano, `python3 tools/gerar-placeholders.py` recria um placeholder no lugar. O script
**não** sobrescreve arquivos que já existem.

---

## 1. Personagens de corpo inteiro (10 arquivos)

Pasta `public/assets/personagens/`. Tamanho **256 × 384 px** (proporção 2:3). PNG transparente. 1 quadro. Exibidos a 128 × 192 no computador e a 64 × 96 no celular.

| Arquivo | Personagem e expressão | Onde aparece |
|---|---|---|
| `lupa-neutro.png` | Detetive Lupa (protagonista do Detetive), neutro | cena das fases, cartão da história na tela inicial |
| `lupa-pensativo.png` | Detetive Lupa, pensativo (mão no queixo, por exemplo) | cena, ao ler dicas e depois de um erro |
| `lupa-comemorando.png` | Detetive Lupa, comemorando | cena, ao acertar; tela final da história |
| `lupa-frustrado.png` | Detetive Lupa, frustrado | cena, logo após um erro de validação |
| `tito-neutro.png` | Tito, o escrivão (ajudante do Detetive) | cena, quando ele fala |
| `ravi-neutro.png` | Engenheiro Ravi (protagonista do Engenheiro), neutro | cena das fases, cartão da história na tela inicial |
| `ravi-pensativo.png` | Engenheiro Ravi, pensativo | cena, ao ler dicas e depois de um erro |
| `ravi-comemorando.png` | Engenheiro Ravi, comemorando | cena, ao acertar; tela final da história |
| `ravi-frustrado.png` | Engenheiro Ravi, frustrado | cena, logo após um erro de validação |
| `orbi-neutro.png` | ORBI, a IA da colônia (ajudante do Engenheiro; pode ser um robô flutuante, um terminal com rosto...) | cena, quando ORBI fala |

## 2. Retratos para as caixas de diálogo (10 arquivos)

Pasta `public/assets/retratos/`. Tamanho **192 × 192 px**. PNG transparente. 1 quadro. Exibidos a 96 × 96 no
computador e a 48 × 48 no celular.
Enquadramento: rosto e ombros, olhando para a direita.

| Arquivo | Personagem e expressão |
|---|---|
| `lupa-neutro.png` | Detetive Lupa, neutro |
| `lupa-pensativo.png` | Detetive Lupa, pensativo |
| `lupa-comemorando.png` | Detetive Lupa, comemorando |
| `lupa-frustrado.png` | Detetive Lupa, frustrado |
| `tito-neutro.png` | Tito, o escrivão |
| `ravi-neutro.png` | Engenheiro Ravi, neutro |
| `ravi-pensativo.png` | Engenheiro Ravi, pensativo |
| `ravi-comemorando.png` | Engenheiro Ravi, comemorando |
| `ravi-frustrado.png` | Engenheiro Ravi, frustrado |
| `orbi-neutro.png` | ORBI |

## 3. Fundos e cenários (7 arquivos)

Pasta `public/assets/fundos/`. Até **1344 px de largura**, de preferência 16:9 (1344 × 756). PNG **opaco**. 1 quadro.
O fundo é ampliado para cobrir a área e pode ser **cortado nas bordas** conforme a tela:
mantenha o que importa no centro e evite texto no desenho.

| Arquivo | Cena | Onde aparece |
|---|---|---|
| `inicio.png` | Capa do jogo: pode misturar os dois mundos (uma mesa de detetive e uma janela para o espaço, por exemplo) | topo da tela inicial, atrás do logo |
| `detetive-fase.png` | Escritório do detetive: mesa, abajur, quadro de cortiça com fichas | faixa da cena em todas as fases do Detetive (a faixa tem cerca de 230 px de altura; os personagens ficam à esquerda e a caixa de diálogo à direita, então a metade direita pode ser mais simples) |
| `detetive-mapa.png` | Arquivo da delegacia, gavetas, pastas de casos | topo do mapa de fases do Detetive |
| `detetive-final.png` | Cena de "caso encerrado" (porta da delegacia, pôr do sol, viatura) | tela final do Detetive, com o Lupa comemorando no centro |
| `engenheiro-fase.png` | Sala de controle da colônia: painéis, telas, janela para o espaço | faixa da cena em todas as fases do Engenheiro (mesma observação do escritório) |
| `engenheiro-mapa.png` | Vista externa da Colônia Vega-3, com módulos e anéis | topo do mapa de fases do Engenheiro |
| `engenheiro-final.png` | Colônia toda iluminada | tela final do Engenheiro, com o Ravi comemorando no centro |

## 4. Ícones (9 arquivos)

Pasta `public/assets/icones/`. Tamanho **64 × 64 px** (inclusive o favicon). PNG transparente.
1 quadro. Exibidos a 16 px ao lado de textos e a 32 px nos destaques: o desenho precisa ser simples.

| Arquivo | Ícone | Onde aparece |
|---|---|---|
| `dica.png` | Lâmpada ou lupa | botão "Dicas" da barra da fase e bloco das dicas já vistas |
| `chave-primaria.png` | Chave (dourada) | botão PK de cada atributo na decomposição |
| `chave-estrangeira.png` | Chave com uma seta ou corrente (de outra cor) | seletor FK de cada atributo na decomposição |
| `tabela.png` | Pequena grade de tabela | cabeçalho de cada tabela criada na decomposição |
| `sucesso.png` | Visto (check) | feedback de acerto; fases concluídas no mapa |
| `erro.png` | X ou ponto de exclamação | feedback de erro |
| `cadeado.png` | Cadeado fechado | fases bloqueadas no mapa |
| `bonus.png` | Estrela | fase bônus no mapa |
| `favicon.png` | Símbolo do jogo | aba do navegador |

## 5. Logo (1 arquivo)

Pasta `public/assets/logo/`. Arquivo `logo.png`, **768 × 256 px** (3:1), PNG transparente, 1 quadro.
Texto "Normaliza Aí" em letras pixeladas (pode ter uma tabela ou uma chave no desenho).
Aparece no topo da tela inicial, exibido a 384 × 128.

---

## Resumo

| Grupo | Pasta | Tamanho | Quantidade |
|---|---|---|---|
| Personagens | `public/assets/personagens/` | 256 × 384 | 10 |
| Retratos | `public/assets/retratos/` | 192 × 192 | 10 |
| Fundos | `public/assets/fundos/` | até 1344 de largura (16:9) | 7 |
| Ícones | `public/assets/icones/` | 64 × 64 | 9 |
| Logo | `public/assets/logo/` | 768 × 256 | 1 |
| **Total** | | | **37** |

Quer mais expressões para o Tito ou para a ORBI? Desenhe, por exemplo, `tito-pensativo.png` (nas duas pastas),
acrescente `"pensativo"` à lista de expressões do personagem em `public/fases/indice.json` e use
`"expressao": "pensativo"` nas falas das fases.
