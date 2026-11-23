#!/usr/bin/env bash
# Database backup (in addition to Supabase's own daily backups).
#
#   SUPABASE_DB_URL="postgresql://postgres.<ref>:<password>@<host>:5432/postgres" bash scripts/backup-db.sh
#
# Writes backups/db-YYYYMMDD-HHMMSS.dump (PostgreSQL custom format: all app tables + login accounts),
# then checks the file can be read back. Keep these files private: they contain user data.
# Uploaded photos live in Supabase Storage and are backed up separately (see docs/MAINTENANCE.md).
set -euo pipefail
: "${SUPABASE_DB_URL:?Set SUPABASE_DB_URL (Supabase → Project Settings → Database → Connection string)}"
OUT_DIR="${BACKUP_DIR:-backups}"
mkdir -p "$OUT_DIR"
FILE="$OUT_DIR/db-$(date -u +%Y%m%d-%H%M%S).dump"
# App data (public schema) + login accounts (auth.users, auth.identities). Supabase's internal auth
# tables (sessions, migrations…) are left out on purpose: users simply sign in again after a restore.
pg_dump "$SUPABASE_DB_URL" --format=custom --no-owner --no-privileges \
  --table="public.*" --table=auth.users --table=auth.identities --file="$FILE"
# Verify: the archive must list our main tables.
CONTENTS="$(pg_restore --list "$FILE")"
for table in profiles subscriptions resumes payments invoices; do
  grep -q "TABLE DATA public $table " <<<"$CONTENTS" || { echo "Backup check failed: $table missing" >&2; exit 1; }
done
echo "Backup written and verified: $FILE ($(du -h "$FILE" | cut -f1))"
