# Normaliza Aí - site estático servido por Nginx.
# Todo o jogo (validação, progresso) roda no navegador; não há backend.
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY public/ /usr/share/nginx/html/

# Trava de segurança: não publica enquanto houver [PREENCHER] nas páginas
# (política de privacidade e termos de uso em public/legal/).
RUN if grep -rl "\[PREENCHER" /usr/share/nginx/html; then \
      echo "ERRO: complete os campos [PREENCHER] dos arquivos acima antes do deploy."; exit 1; \
    fi

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
