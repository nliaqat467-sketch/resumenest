#!/usr/bin/env bash
# Runs the migrations + security tests against a throwaway LOCAL PostgreSQL database
# (a stand-in for Supabase's auth/storage schemas is created first).
# Usage: bash supabase/tests/run-local.sh   (needs psql and permission to create databases)
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
DB="${DB:-career_studio_rls_test}"
dropdb --if-exists "$DB"
createdb "$DB"
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$DIR/supabase_mock.sql"
for file in "$DIR"/../migrations/*.sql; do
  psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$file"
done
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$DIR/rls_tests.sql" | grep -E "^(PASS|FAIL)|passed"
dropdb "$DB"
