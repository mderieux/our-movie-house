#!/usr/bin/env bash
# Read-only logical backup of Our Movie House, run locally by the database owner.
set -euo pipefail
umask 077
command -v supabase >/dev/null || { echo "Install the Supabase CLI first."; exit 1; }
command -v docker >/dev/null || { echo "Install and start Docker first."; exit 1; }
docker info >/dev/null 2>&1 || { echo "Start Docker before continuing."; exit 1; }
command -v shasum >/dev/null || { echo "shasum is required."; exit 1; }
# Deliberately use a folder outside the source repository.
root="$HOME/OurMovieHouse-Private-Backups"
mkdir -p "$root"
chmod 700 "$root"
out="$(mktemp -d "$root/backup-$(date +%Y%m%d-%H%M%S)-XXXXXX")"
echo "Destination: $out"
echo "Use the direct or SESSION pooler PostgreSQL URI from Supabase Connect."
echo "Enter the URI locally, including the database password. It will not be echoed."
IFS= read -r -s -p "Database connection URI: " db_url
printf '\n'
trap 'unset db_url' EXIT
case "$db_url" in
  postgresql://*|postgres://*) ;;
  *) echo "Not a PostgreSQL connection URI."; exit 1 ;;
esac
case "$db_url" in
  *vybdircfqajodsrtkyrv*) ;;
  *) echo "URI does not identify the expected Our Movie House project."; exit 1 ;;
esac
cd "$out"
# No restore, migration, project creation or production write commands.
supabase db dump --remote="$db_url" -f roles.sql --role-only
supabase db dump --remote="$db_url" -f schema.sql
supabase db dump --remote="$db_url" -f data.sql --use-copy --data-only -x 'storage.buckets_vectors' -x 'storage.vector_indexes'
unset db_url
for file in roles.sql schema.sql data.sql; do
  test -s "$file" || { echo "Missing or empty $file"; exit 1; }
  chmod 600 "$file"
done
shasum -a 256 roles.sql schema.sql data.sql > SHA256SUMS
chmod 600 SHA256SUMS
shasum -a 256 -c SHA256SUMS
echo "Logical backup files generated and checksums verified."
echo "This does NOT prove recoverability. Follow the recovery checklist."
echo "Keep the directory private; do not upload the SQL files or credentials."
