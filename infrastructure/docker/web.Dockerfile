FROM nginx:1.28-alpine
COPY --chmod=0644 infrastructure/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY apps/web/dist/ /usr/share/nginx/html/
RUN chmod -R a+rX /usr/share/nginx/html
