# Normaliza Aí

Um jogo para aprender normalização de bancos de dados relacionais. O aluno escolhe uma de duas histórias:
um **detetive** que desmonta fichas policiais cheias de contradições para descobrir quem roubou um colar,
ou um **engenheiro** que conserta, subsistema por subsistema, o banco de dados mal projetado de uma colônia
espacial. Nas duas, o caminho é o mesmo: encontrar anomalias, descobrir dependências funcionais e decompor
tabelas até a 3FN.

**Jogar:** https://andrebatista.dev.br/normaliza-ai/

Funciona no navegador, sem instalação e sem cadastro. Basta passar o link para a turma.

---

## O que o jogo é, e o que não é

**O Normaliza Aí é:**

- uma prática guiada de normalização: anomalias, dependências funcionais (DFs), 1FN, 2FN, 3FN e, como bônus, FNBC;
- um jogo de **fazer**, não de responder questionário: o aluno marca dependências, cria tabelas, arrasta
  atributos e define chaves primárias e estrangeiras;
- corrigido por algoritmos, não por gabarito: decomposições corretas diferentes são aceitas, e qualquer conjunto
  de DFs equivalente ao das regras também (algumas convenções do jogo valem para todos; veja [Limitações](#limitações));
- um ambiente para errar com explicação: ao errar, o jogo diz **qual regra foi violada**
  ("o atributo X depende só de parte da chave") sem entregar a resposta;
- um complemento às suas aulas, para duas ou três aulas práticas, laboratório ou atividade extraclasse.

**O Normaliza Aí não é:**

- um curso completo de Banco de Dados: não trata de modelagem conceitual (ER), SQL, índices, transações
  ou desnormalização;
- uma cobertura completa da teoria: 4FN, 5FN, dependências multivaloradas e de junção ficam de fora;
- um substituto do professor: as dicas e os feedbacks orientam, mas a discussão do porquê de cada forma
  normal rende muito mais em aula;
- uma ferramenta de avaliação formal: ainda não há registro do desempenho dos alunos para o professor
  (veja [Funcionalidades futuras](#funcionalidades-futuras)).

---

## Para quem e quanto tempo

- **Público:** estudantes de cursos técnicos em Informática, tecnólogos em Análise e Desenvolvimento de Sistemas
  e graduações em Ciência da Computação e áreas afins, em disciplinas de Banco de Dados.
- **Duração (estimativa, ainda não medida com turmas):** de 1h30 a 2h30 para as 10 fases principais de uma
  história, dependendo da turma. A fase bônus (FNBC) leva de 10 a 20 minutos.
- **Equipamento:** computador com navegador atualizado. Funciona em tablet (arrastar com o dedo);
  no celular é possível, mas apertado.
- **Idioma:** português.
- **Acessibilidade:** tudo pode ser feito sem arrastar: por clique ou pelo teclado (Tab, Enter e Esc).

### Pré-requisitos

O aluno deve conhecer o básico do modelo relacional:

- tabela, linha (tupla), coluna (atributo);
- chave primária, chave candidata e chave estrangeira;
- a ideia de que uma tabela guarda fatos sobre um assunto.

Não é preciso saber SQL. Ao final de cada fase, o jogo mostra os `CREATE TABLE` gerados a partir da solução do
aluno, como ponte para o [SQL Planet](https://andrebatista.dev.br/sql-planet/).

---

## Conteúdo e objetivos de aprendizagem

As duas histórias têm a **mesma progressão pedagógica**, com dados e enredos diferentes. O progresso de cada
história é separado: um aluno pode jogar a segunda como revisão, ou a turma pode se dividir entre as duas.

| Fase | Conceito | Ao concluir, o aluno é capaz de... |
|---|---|---|
| 1 | Anomalias de atualização e exclusão | reconhecer que um fato repetido em várias linhas pode se contradizer, e que apagar uma linha pode apagar junto um fato de outro assunto |
| 2 | Anomalia de inserção (e revisão das três) | explicar por que não dá para guardar um fato sem o outro quando dois assuntos dividem a mesma tabela |
| 3 | 1FN: atributos compostos e multivalorados | identificar valores não atômicos e transformá-los em colunas ou linhas; escolher a nova chave |
| 4 | 1FN: grupos repetidos | reconhecer colunas numeradas que repetem a mesma informação e eliminá-las |
| 5 | Dependências funcionais | deduzir DFs a partir das regras de negócio, distinguindo-as de coincidências nos dados de exemplo |
| 6 | 2FN: dependência parcial | identificar atributos que dependem de parte de uma chave composta e separá-los |
| 7 | 2FN: duas parciais e uma total | decompor uma tabela com duas dependências parciais, mantendo a tabela de ligação |
| 8 | 3FN: dependência transitiva | identificar um atributo que depende de outro atributo não chave e separá-lo |
| 9 | 3FN: cadeia de transitivas | decompor uma cadeia A → B → C → D em tabelas ligadas por chaves estrangeiras |
| 10 | Desafio integrado | levar uma tabela "suja" (com problemas de todas as formas) até a 3FN |
| Bônus | FNBC | reconhecer uma tabela que está na 3FN mas não na FNBC, e perceber que a FNBC pode custar uma dependência |

A fase bônus só é liberada depois da fase 10 e aparece como conteúdo extra.

### Como é uma fase

Cada fase traz um trecho da história, uma tabela problemática com linhas de exemplo e as **regras de negócio**
em linguagem natural (por exemplo, "cada perito trabalha em um único laboratório"). Depois, o aluno passa
pelas etapas da fase:

1. **Anomalias** (fases 1 e 2): marcar na tabela as células, linhas ou colunas que provam a anomalia e
   classificá-la como de inserção, atualização ou exclusão.
2. **Atomizar** (fases 3, 4 e 10): classificar cada coluna como atômica, composta, multivalorada ou parte
   de um grupo repetido. O jogo então mostra a tabela na 1FN.
3. **Dependências funcionais**: montar as DFs (determinante → dependentes) a partir das regras.
4. **Decompor e validar**: criar tabelas, colocar os atributos, marcar PK e FK e validar.

Até três **dicas** progressivas por fase estão sempre disponíveis. O uso de dicas fica registrado.

---

## Como o jogo corrige as respostas

- **Dependências funcionais:** o jogo compara o **fecho** das DFs do aluno com o das DFs da fase. Por isso
  aceita conjuntos equivalentes: quem escreve `A → B, C` e quem escreve `A → B` e `A → C` acertam igual.
  Uma DF que não vale é apontada com a linha de dados que a contradiz ("nas linhas 1 e 3, descricao é igual,
  mas local_encontrado muda") ou com o aviso de que nenhuma regra a garante. Uma DF que falta é indicada pelo
  atributo ("ainda falta descobrir do que duracao_min depende").
- **Decomposição:** o jogo verifica, nesta ordem, e mostra o primeiro problema:
  1. se todo atributo da tabela original está em alguma tabela nova;
  2. se a chave primária de cada tabela identifica as linhas e é mínima;
  3. se cada tabela está na forma normal pedida pela fase (2FN, 3FN ou FNBC);
  4. se a decomposição é **sem perda** (teste do chase): juntando as tabelas, não surgem linhas falsas.
     Quando os dados de exemplo mostram o problema, o jogo diz quantas linhas falsas aparecem;
  5. se as dependências funcionais foram **preservadas** (exceto na fase bônus, que explica por quê);
  6. se as chaves estrangeiras apontam para a chave primária de outra tabela e se nenhuma está faltando.
- **Soluções diferentes são aceitas.** Uma solução já na 3FN é aceita numa fase de 2FN (e o jogo avisa que
  ela foi além do pedido). Na 1FN, tanto manter uma tabela com chave composta quanto separar os valores
  multivalorados em outra tabela são aceitos.
- **Nomes de tabelas** são livres (letras minúsculas sem acento, números e `_`).

---

## Sugestões de uso em aula

- **Introdução (antes da teoria):** deixe a turma jogar as fases 1 e 2 e use as anomalias encontradas para
  motivar a normalização. Tempo: cerca de 20 minutos.
- **Prática (depois da teoria):** uma aula por bloco. Por exemplo, fases 3 a 5 (1FN e DFs), depois 6 a 9
  (2FN e 3FN). Tempo: de 40 a 50 minutos por bloco.
- **Revisão:** a fase 10 sozinha funciona como revisão antes da prova; quem já terminou uma história pode
  jogar a outra, que tem os mesmos conceitos com dados novos.
- **Em duplas:** um aluno lê as regras de negócio em voz alta e o outro monta as DFs e as tabelas.
  Revezem a cada fase.
- **As duas histórias na mesma turma:** metade joga o Detetive e metade o Engenheiro; depois, as duplas
  comparam as soluções das fases de mesmo número.
- **Pausas para discussão** que costumam render:
  - por que a "dependência" que aparece nos dados não vale (fase 5: os dois peritos com o mesmo nome);
  - por que a chave muda quando um atributo multivalorado vira linhas (fase 3);
  - por que separar só o detetive não basta na cadeia caso → detetive → distrito (fase 9);
  - o que acontece se as tabelas não têm um atributo em comum que seja chave (junção com perda);
  - por que a 3FN é o alvo mais comum, e não a FNBC (fase bônus);
  - como os `CREATE TABLE` gerados refletem as chaves que o aluno escolheu.
- **Desafio extra:** peça que o aluno invente uma regra de negócio nova para uma fase (por exemplo,
  "um suspeito pode morar em vários bairros") e discuta como a decomposição mudaria.

### Cuidados

- O progresso fica no navegador. Em computadores de laboratório compartilhados, outro aluno verá o jogo salvo;
  oriente a usar **Reiniciar** ao começar. Numa janela anônima, o progresso se perde ao fechá-la.
- Para continuar em outro computador, o aluno usa **Exportar progresso** (gera um código de texto) e depois
  **Importar progresso** no outro computador.

---

## Como interpretar o progresso dos alunos

Enquanto não há painel do professor, o acompanhamento é feito com o próprio aluno:

- **Tela final da história:** mostra o tempo total, o número de tentativas de validação e as dicas usadas.
  Peça uma captura dessa tela como comprovação.
- **Mapa da história:** fases concluídas aparecem marcadas. Uma fase só libera a seguinte depois de concluída.
- **Código de progresso:** o aluno pode enviar o código de **Exportar progresso**. Para ver o mapa dele,
  abra o jogo numa **janela anônima** (para não substituir o seu progresso) e use **Importar progresso**.
- **Como ler os números:**
  - muitas tentativas numa fase de DFs costumam indicar confusão entre coincidência nos dados e regra de negócio;
  - muitas tentativas na decomposição costumam vir de chave primária errada ou de chave estrangeira esquecida,
    e não da forma normal em si;
  - dicas usadas não são ruins: a terceira dica de cada fase é quase uma explicação, útil para quem travou.
    Vale combinar com a turma quando usá-las.

---

## Privacidade

- O jogo não tem cadastro: não pede nome, e-mail, idade nem senha.
- O progresso fica só no navegador de cada aluno.
- Estatísticas de uso (quantas pessoas jogam, fases concluídas, tempo, tipos de erro) só são enviadas se a pessoa
  aceitar no aviso que aparece na primeira visita. Elas vão para um servidor do próprio autor (Umami), sem cookies
  e sem guardar o endereço IP.
- No menu **Privacidade**, o aluno pode mudar essa escolha, baixar e apagar os próprios dados.
- Detalhes na [política de privacidade](https://andrebatista.dev.br/normaliza-ai/legal/privacidade.pt-BR.html).

## Limitações

- O jogo verifica a decomposição a partir das DFs declaradas em cada fase. Ele não detecta dependências
  multivaloradas (4FN) nem avalia a qualidade dos nomes escolhidos para as tabelas.
- Na 1FN, o aluno classifica as colunas, e a transformação (colunas e linhas novas) é feita pelo jogo.
- Os tipos no `CREATE TABLE` gerado são simples (`INTEGER`, `VARCHAR(100)`, `DATE`, `TIME`, `DECIMAL`),
  pensados para leitura e não para um projeto real.
- As chaves estrangeiras são marcadas atributo por atributo e precisam ter o mesmo nome da chave primária
  referenciada.
- O jogo recusa uma tabela cujos atributos já estão todos em outra tabela, mesmo quando a decomposição seria
  tecnicamente válida, por considerá-la redundante.
- O progresso fica só no navegador usado (veja Cuidados).
- Por enquanto, só em português.

---

## Funcionalidades futuras

- **Painel do professor:** turmas com código de acesso, acompanhamento por aluno e por fase, os erros mais
  frequentes da turma e exportação de relatório.
- **Versão em inglês**, com seletor de idioma.
- **Fases criadas pelo professor:** o formato das fases já é um arquivo de dados; falta uma tela para criá-las
  sem editar arquivos.

---

## Licença

Código aberto sob a [licença MIT](LICENSE). Você pode usar, copiar, modificar e distribuir, inclusive em
outras instituições, mantendo o aviso de copyright.

## Como citar

Se usar o Normaliza Aí em aulas, materiais ou trabalhos, cite o repositório:

**ABNT (NBR 6023):**

BATISTA, André Luiz França. **Normaliza Aí**: jogo educacional para o ensino de normalização de bancos de
dados relacionais. Ituiutaba: Instituto Federal do Triângulo Mineiro, 2026. Software. Disponível em:
https://github.com/andreluizfrancabatista/normaliza-ai. Acesso em: dia mês ano.

**BibTeX:**

```bibtex
@software{batista2026normalizaai,
  author  = {Batista, André Luiz França},
  title   = {{Normaliza Aí}: jogo educacional para o ensino de normalização de bancos de dados relacionais},
  year    = {2026},
  url     = {https://github.com/andreluizfrancabatista/normaliza-ai},
  license = {MIT}
}
```

---

## Créditos

<sub>Desenvolvido por André Luiz França Batista, professor do Instituto Federal do Triângulo Mineiro (IFTM),
campus Ituiutaba. É o segundo jogo de uma série; o primeiro é o
[SQL Planet](https://andrebatista.dev.br/sql-planet/).
Fontes: Chakra Petch, Atkinson Hyperlegible e JetBrains Mono (SIL Open Font License; textos das licenças em
`public/fonts/`). Arte gerada com o Gemini e código escrito com o apoio do Claude, sob especificação e revisão do
autor. Lista completa de componentes de terceiros: [TERCEIROS.md](TERCEIROS.md).
Documentação técnica para desenvolvimento: [README-DEV.md](README-DEV.md).</sub>
