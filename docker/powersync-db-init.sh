#!/usr/bin/env bash
set -euo pipefail

export PGHOST="${PGHOST:-db}"
export PGUSER="${PGUSER:-${POSTGRES_USER:-}}"
export PGPASSWORD="${PGPASSWORD:-${POSTGRES_PASSWORD:-}}"
export PGDATABASE="${PGDATABASE:-${POSTGRES_DB:-}}"

if [[ -z "${PGUSER}" || -z "${PGPASSWORD}" || -z "${PGDATABASE}" ]]; then
  echo "powersync-db-init: PGUSER, PGPASSWORD, and PGDATABASE are required" >&2
  exit 1
fi

echo "powersync-db-init: waiting for ${PGHOST} (database=${PGDATABASE} user=${PGUSER})"
ready=0
for _attempt in $(seq 1 30); do
  if pg_isready >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 1
done

if [[ "${ready}" -ne 1 ]]; then
  echo "powersync-db-init: postgres at ${PGHOST} is not ready" >&2
  pg_isready || true
  exit 1
fi

psql -v ON_ERROR_STOP=1 -f /init.sql
echo "powersync-db-init: powersync database and publication ready"