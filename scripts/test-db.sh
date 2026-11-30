#!/usr/bin/env bash
# Throwaway local Postgres test of all migrations + the end-to-end draw, then verify.py on
# the exported pack. Needs PostgreSQL 15+ binaries on PATH (initdb, pg_ctl, psql).
# Usage: scripts/test-db.sh
set -euo pipefail
cd "$(dirname "$0")/.."
TMP=$(mktemp -d)
export PGHOST=$TMP PGPORT=5499 PGUSER=postgres PGDATABASE=postgres
trap 'pg_ctl -D "$TMP/data" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$TMP"' EXIT

initdb -D "$TMP/data" -A trust -U postgres >/dev/null
pg_ctl -D "$TMP/data" -o "-p $PGPORT -k $TMP -c listen_addresses=''" -l "$TMP/log" start >/dev/null
sleep 1

psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/supabase_stub.sql
for f in supabase/migrations/*.sql; do psql -X -q -v ON_ERROR_STOP=1 -f "$f"; done
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/e2e_draw.sql
python3 scripts/export_pack.py test-major "$TMP/pack"
python3 -I tools/verify/verify.py "$TMP/pack"
