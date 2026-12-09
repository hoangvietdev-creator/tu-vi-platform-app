FROM mongo:8.0
COPY --chmod=0644 infrastructure/docker/mongo-init.js /docker-entrypoint-initdb.d/tuvi.js
