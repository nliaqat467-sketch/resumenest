#!/usr/bin/env bash
# Restore a backup made by backup-db.sh — into a NEW, EMPTY Supabase project that already has
# all migrations applied (supabase/migrations). Never run it against your live database unless
# you are recovering from a disaster and have a fresh backup of the current state.
#
#   TARGET_DB_URL="postgresql://..." CONFIRM_RESTORE=yes bash scripts/restore-db.sh backups/db-20261122-030000.dump
#
# Steps: 1) empty the app tables in the target (the migrations' starting rows are replaced by the backup's),
#        2) load the backup's data in one transaction (all or nothing).
set -euo pipefail
FILE="${1:?Usage: restore-db.sh <backup.dump>}"
: "${TARGET_DB_URL:?Set TARGET_DB_URL to the database to restore into}"
[ "${CONFIRM_RESTORE:-}" = "yes" ] || { echo "This REPLACES all data in the target database. Re-run with CONFIRM_RESTORE=yes." >&2; exit 1; }
pg_restore --list "$FILE" >/dev/null   # fails early if the file is not a valid backup

psql "$TARGET_DB_URL" -v ON_ERROR_STOP=1 -q <<'SQL'
do $$
declare tables text;
begin
  select string_agg(format('public.%I', tablename), ', ') into tables from pg_tables where schemaname = 'public';
  execute 'truncate ' || tables || ' restart identity cascade';
  if to_regclass('auth.identities') is not null then execute 'truncate auth.identities cascade'; end if;
  truncate auth.users cascade;
end $$;
SQL

# session_replication_role=replica: sign-up triggers must not run again while rows are copied back.
PGOPTIONS="-c session_replication_role=replica" pg_restore --dbname="$TARGET_DB_URL" --data-only --no-owner --no-privileges --single-transaction "$FILE"

# Continue invoice numbers after the restored ones.
psql "$TARGET_DB_URL" -v ON_ERROR_STOP=1 -q -c "select setval('public.invoice_number_seq', greatest(coalesce((select max(split_part(number, '-', 3)::bigint) from public.invoices), 0), 1), (select count(*) > 0 from public.invoices))"
echo "Restore finished. Check row counts, then sign in with a test account."
