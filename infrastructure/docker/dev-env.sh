#!/usr/bin/env sh
# Generate local-only secrets without printing them or overwriting an existing file.
set -euC
umask 077
target="${1:-.env}"
postgres_password="$(openssl rand -hex 32)"
mongo_admin_password="$(openssl rand -hex 32)"
mongo_password="$(openssl rand -hex 32)"
engineering_password="$(openssl rand -hex 32)"
cat > "$target" <<VALUES
TUVI_POSTGRES_PASSWORD=$postgres_password
TUVI_MONGO_ADMIN_PASSWORD=$mongo_admin_password
TUVI_MONGO_PASSWORD=$mongo_password
TUVI_ENGINEERING_PASSWORD=$engineering_password
TUVI_PROFILES=storage,engineering
VALUES
