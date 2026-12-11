#!/usr/bin/env bash
# Runs the migrations + RLS tests against a THROWAWAY local Postgres. Usage: PGHOST=/tmp PGPORT=5544 PGUSER=postgres ./scripts/test-sql.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DB=forge_rls_test
psql -v ON_ERROR_STOP=1 -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
for r in anon authenticated service_role; do psql -q -d postgres -c "drop role if exists $r" 2>/dev/null || true; done
psql -v ON_ERROR_STOP=1 -q -d $DB -f supabase/tests/00_supabase_stub.sql
for f in supabase/migrations/*.sql; do echo "-- $f"; psql -v ON_ERROR_STOP=1 -q -d $DB -f "$f"; done
psql -q -d $DB -f supabase/tests/rls_test.sql
