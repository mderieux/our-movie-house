#!/usr/bin/env bash
set -euo pipefail
# This script creates a disposable database on the GitHub-hosted runner only.
test "${GITHUB_ACTIONS:-}" = true
db=omh_importer_fixture
sudo systemctl start postgresql
sudo -u postgres createdb "$db"
trap 'sudo -u postgres dropdb --if-exists "$db"' EXIT
sudo -u postgres psql -X -v ON_ERROR_STOP=1 -d "$db" < tests/importer-db-fixture.sql
python3 - <<'PY' | sudo -u postgres psql -X -v ON_ERROR_STOP=1 -d "$db"
from pathlib import Path
s=Path("database/admin-people-awards.sql").read_text()
start=s.index("create function public.omh_admin_add_credit(")
end=s.index("commit;",start)
print(s[start:end])
PY
# psql reads relative includes relative to the working SQL file.
(cd tests && sudo -u postgres psql -X -v ON_ERROR_STOP=1 -d "$db" < importer-db-checks.sql)
