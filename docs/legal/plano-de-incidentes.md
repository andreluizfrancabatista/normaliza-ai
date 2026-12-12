# Plano de resposta a incidentes de segurança - Normaliza Aí

Documento interno (não é publicado no site). Rascunho para revisão do autor e, se possível, de um advogado.

## 1. Que dados podem ser atingidos

| Onde | Dados | Identifica alguém? |
|---|---|---|
| Navegador de cada jogador | progresso, rascunhos, escolha de estatísticas, eventos locais | Não sai do aparelho; um incidente no servidor não o atinge |
| Banco do Umami (VPS) | páginas, eventos do jogo, navegador, sistema, tela, idioma, localização aproximada | Não diretamente (sem IP, sem cookie, código de visitante diário) |
| Logs de acesso do Nginx do host (VPS) | IP, data e hora, página, navegador | Sim, o IP é dado pessoal |
| Credenciais da VPS e do Umami | senhas e chaves do autor | Não são dados de jogadores, mas dão acesso aos itens acima |

## 2. O que fazer, nesta ordem

1. **Conter (no mesmo dia):** trocar senhas da VPS, do Umami e do GitHub; revogar chaves SSH desconhecidas;
   se preciso, tirar o site do ar (`docker compose down`) ou bloquear o acesso pelo firewall.
2. **Registrar:** anotar quando o incidente foi descoberto, o que aconteceu, quais dados foram afetados, quantas
   pessoas podem ter sido afetadas e o que foi feito. Guardar esse registro por no mínimo 5 anos, mesmo que o
   incidente não precise ser comunicado (Resolução CD/ANPD nº 15/2024).
3. **Avaliar o risco:** o incidente pode causar risco ou dano relevante às pessoas? Para este jogo, o cenário mais
   provável (vazamento de estatísticas sem identificação) tende a ser de baixo risco; vazamento dos logs com IP
   exige avaliação mais cuidadosa. Na dúvida, consultar um advogado.
4. **Comunicar, se houver risco ou dano relevante:**
   - à ANPD, pelo formulário de Comunicação de Incidente de Segurança no site gov.br/anpd, em até 3 dias úteis
     a partir de quando se soube que dados pessoais foram afetados (podendo complementar depois);
     verificar se o prazo em dobro para agentes de pequeno porte se aplica;
   - às pessoas afetadas, no mesmo prazo. Como o jogo não tem cadastro nem e-mail, o aviso é publicado em
     destaque na página inicial do jogo e no site pessoal, por pelo menos 3 meses, em linguagem simples:
     o que aconteceu, quais dados, quais riscos, o que foi feito e o contato para dúvidas.
5. **Corrigir a causa** e atualizar este plano.

## 3. Contatos

- Responsável: André Luiz França Batista - [PREENCHER: e-mail e telefone para emergências]
- Hospedagem: Hostinger - [PREENCHER: canal de suporte e de abuso da Hostinger]
- Advogado ou assessoria (se houver): [PREENCHER]

## 4. Prevenção (revisar a cada 6 meses)

- Manter Ubuntu, Docker, Nginx e Umami atualizados.
- Senha forte e única no Umami; acesso à VPS só por chave SSH.
- Apagar estatísticas e logs mais antigos que os prazos da política de privacidade.
- Backup do banco do Umami, guardado com acesso restrito.
