#!/bin/sh
set -e

build_database_url() {
  bun -e "
    const user = encodeURIComponent(process.env.POSTGRES_USER ?? '');
    const password = encodeURIComponent(process.env.POSTGRES_PASSWORD ?? '');
    const database = encodeURIComponent(process.env.POSTGRES_DB ?? '');
    const host = process.env.POSTGRES_HOST ?? 'db';
    const port = process.env.POSTGRES_PORT ?? '5432';
    console.log(\`postgresql://\${user}:\${password}@\${host}:\${port}/\${database}?schema=public\`);
  "
}

if [ -n "${POSTGRES_USER}" ] && [ -n "${POSTGRES_PASSWORD}" ] && [ -n "${POSTGRES_DB}" ]; then
  export DATABASE_URL="$(build_database_url)"
elif [ -z "${DATABASE_URL}" ]; then
  echo "DATABASE_URL is not set. Configure POSTGRES_USER, POSTGRES_PASSWORD, and POSTGRES_DB in Dokploy." >&2
  exit 1
fi

cd /app/packages/database
bunx prisma migrate deploy
# CMD is bun dist/index.js — must run from apps/api, not packages/database
cd /app/apps/api
exec "$@"
