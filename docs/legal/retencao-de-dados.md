# Retenção de dados - como cumprir os prazos da política de privacidade

A política de privacidade promete guardar **estatísticas (Umami)** e **logs de acesso do servidor** por até
**12 meses**. Faça a conferência abaixo uma vez por ano (sugestão: todo mês de dezembro).

## 1. Logs do Nginx do host

O Ubuntu já apaga logs antigos com o `logrotate`. Confira quanto tempo eles ficam guardados:

```bash
cat /etc/logrotate.d/nginx
```

- `daily` com `rotate 14` = 14 dias; `weekly` com `rotate 52` = 1 ano. Qualquer combinação de até 12 meses
  cumpre a política. O padrão do Ubuntu fica bem abaixo disso.
- Os logs do container do Normaliza Aí já estão limitados (sem log de acesso e no máximo 3 MB de log de erro).

## 2. Estatísticas do Umami

O Umami não apaga dados antigos sozinho. Uma vez por ano, apague o que tiver mais de 12 meses.

1. Faça backup do banco antes (no diretório do Umami, ex.: `/opt/umami`):
   ```bash
   cd /opt/umami && docker compose ps     # veja o nome do serviço do banco (ex.: db)
   docker compose exec db pg_dump -U umami umami > /root/umami-backup-$(date +%F).sql
   ```
2. Abra o banco e confira os nomes das tabelas (eles podem mudar entre versões do Umami):
   ```bash
   docker compose exec db psql -U umami umami -c '\dt'
   ```
3. Apague os registros com mais de 12 meses das tabelas de eventos e sessões que tiverem a coluna `created_at`
   (na versão 2 do Umami: `website_event`, `event_data`, `session_data` e `session`):
   ```sql
   DELETE FROM event_data    WHERE created_at < now() - interval '12 months';
   DELETE FROM website_event WHERE created_at < now() - interval '12 months';
   DELETE FROM session_data  WHERE created_at < now() - interval '12 months';
   DELETE FROM session       WHERE created_at < now() - interval '12 months';
   ```
4. Confira no painel do Umami se os números recentes continuam lá.

Usuário, senha e nome do banco acima seguem o `docker-compose.yml` padrão do Umami; use os do seu
`/opt/umami/docker-compose.yml` se forem diferentes. Esse backup também guarda dados por no máximo 12 meses:
apague backups antigos.
