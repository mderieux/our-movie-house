#!/usr/bin/env bash
set -euo pipefail
bash -n scripts/backup-database.sh
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/bin" "$tmp/home"
cat > "$tmp/bin/docker" <<'MOCK'
#!/usr/bin/env bash
[[ "$1" == info ]]
MOCK
cat > "$tmp/bin/supabase" <<'MOCK'
#!/usr/bin/env bash
set -euo pipefail
[[ "$1 $2" == "db dump" ]]
file=""
while (($#)); do
 if [[ "$1" == "-f" ]]; then shift; file="$1"; fi
 shift
done
case "$file" in roles.sql|schema.sql|data.sql) ;; *) exit 1 ;; esac
if [[ "${MOCK_FAIL:-}" == "$file" ]]; then exit 7; fi
printf 'mock export, not a database backup\n' > "$file"
MOCK
chmod +x "$tmp/bin/"*
export PATH="$tmp/bin:$PATH" HOME="$tmp/home"
uri='postgresql://postgres:'; uri+='fixture@db.vybdircfqajodsrtkyrv.example.invalid:5432/postgres'
printf '%s\n' "$uri" | bash scripts/backup-database.sh > "$tmp/ok.log"
grep -q 'checksums verified' "$tmp/ok.log"
dir="$(find "$HOME/OurMovieHouse-Private-Backups" -mindepth 1 -maxdepth 1 -type d | head -n 1)"
(cd "$dir" && shasum -a 256 -c SHA256SUMS)
if printf '%s\n' 'postgresql://postgres:'"fixture@db.other-project.example.invalid:5432/postgres" | bash scripts/backup-database.sh > "$tmp/invalid.log" 2>&1; then echo 'Unexpected acceptance of wrong project'; exit 1; fi
if printf '%s\n' "$uri" | MOCK_FAIL=data.sql bash scripts/backup-database.sh > "$tmp/fail.log" 2>&1; then echo 'Unexpected backup success'; exit 1; fi
if grep -q 'checksums verified' "$tmp/fail.log"; then echo 'Partial export reported as successful'; exit 1; fi
echo 'PASS: backup script syntax, mock exports, checksums, wrong project and partial export failure. No database connection made.'
