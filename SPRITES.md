# Normaliza Aí - lista de sprites e arte

Tudo o que precisa ser desenhado para o jogo. Hoje cada arquivo abaixo já existe como **placeholder**
(uma forma simples com o nome do arquivo escrito). Para a arte aparecer, basta **substituir o arquivo,
mantendo o mesmo nome, o mesmo tamanho e o formato PNG**. Não é preciso mexer em código.

## Estilo escolhido: pixel art

- **Por quê:** é muito mais viável desenhar sozinho em resolução pequena (um personagem tem 64 × 96 pixels),
  o estilo combina com a proposta de jogo e, com `image-rendering: pixelated`, a arte fica nítida em qualquer
  tela, porque o navegador amplia cada pixel em blocos inteiros, sem borrar.
- **Escala:** o jogo mostra a arte em múltiplos inteiros do tamanho original (2x e 3x). Desenhe no tamanho
  da tabela abaixo, pixel a pixel. **Não** entregue versões ampliadas: o jogo amplia sozinho.
- **Paleta:** livre, mas vale manter uma paleta por história, coerente com as cores da interface:
  - Detetive: noir com papel envelhecido e luz de abajur (marrons, sépia, âmbar `#e8b04b`, vermelho tijolo).
  - Engenheiro: painel de colônia espacial (azuis escuros, ciano `#4fd6c8`, toques de amarelo).
- **Formato:** PNG de 32 bits com **fundo transparente** (exceto os fundos de cenário, que são opacos).
- **Sem animação por quadros:** todos os arquivos têm **1 quadro**. O leve movimento de "respiração" dos
  personagens é feito pelo CSS. Assim não é preciso montar spritesheets.
- **Enquadramento dos personagens:** corpo inteiro, pés encostados na borda de baixo, centralizado na largura,
  olhando levemente para a direita (o diálogo fica à direita do personagem).

## Como substituir

1. Desenhe no tamanho exato da tabela.
2. Salve com o mesmo nome, na mesma pasta (`public/assets/...`), por cima do placeholder.
3. Commit, push e, na VPS, `git pull && docker compose up -d --build`.

Se apagar um arquivo por engano, recrie o placeholder com
`python3 tools/gerar-placeholders.py` (requer `pip install pillow`). O script **não** sobrescreve arquivos
que já existem, então sua arte fica protegida.

---

## 1. Personagens de corpo inteiro (10 arquivos)

Pasta `public/assets/personagens/`. Tamanho **64 × 96 px**. PNG transparente. 1 quadro.

| Arquivo | Personagem e expressão | Onde aparece |
|---|---|---|
| `lupa-neutro.png` | Detetive Lupa (protagonista do Detetive), neutro | cena das fases (exibido a 128 × 192), cartão da história na tela inicial |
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

Pasta `public/assets/retratos/`. Tamanho **48 × 48 px**. PNG transparente (ou com fundo, se preferir uma
moldura). 1 quadro. Exibidos a 96 × 96 (2x) no computador e a 48 × 48 no celular.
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

Pasta `public/assets/fundos/`. Tamanho **320 × 180 px** (16:9). PNG **opaco**. 1 quadro.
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

Pasta `public/assets/icones/`. Tamanho **16 × 16 px** (favicon: **32 × 32 px**). PNG transparente.
1 quadro. Exibidos a 16 px ao lado de textos e a 32 px nos destaques.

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
| `favicon.png` (32 × 32) | Símbolo do jogo | aba do navegador |

## 5. Logo (1 arquivo)

Pasta `public/assets/logo/`. Arquivo `logo.png`, **192 × 64 px**, PNG transparente, 1 quadro.
Texto "Normaliza Aí" em letras pixeladas (pode ter uma tabela ou uma chave no desenho).
Aparece no topo da tela inicial, exibido a 384 × 128 (2x).

---

## Resumo

| Grupo | Pasta | Tamanho | Quantidade |
|---|---|---|---|
| Personagens | `public/assets/personagens/` | 64 × 96 | 10 |
| Retratos | `public/assets/retratos/` | 48 × 48 | 10 |
| Fundos | `public/assets/fundos/` | 320 × 180 | 7 |
| Ícones | `public/assets/icones/` | 16 × 16 (favicon 32 × 32) | 9 |
| Logo | `public/assets/logo/` | 192 × 64 | 1 |
| **Total** | | | **37** |

Quer mais expressões para o Tito ou para a ORBI? Desenhe, por exemplo, `tito-pensativo.png` (nas duas pastas),
acrescente `"pensativo"` à lista de expressões do personagem em `public/fases/indice.json` e use
`"expressao": "pensativo"` nas falas das fases.
