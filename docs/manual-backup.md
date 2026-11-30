# Private manual database backup (free-tier)
Status: not run or restore-verified. The owner must run this locally. The assistant connection does not expose database backups or a PostgreSQL connection credential. Do not share credentials, dumps, or Auth records in chat or the public repository.

## Create the logical backup
1. Install Supabase CLI and Docker Desktop locally following official documentation. Start Docker.
2. Open the project's Supabase Connect panel. Choose the direct connection URI or the **Session pooler** URI (not transaction pooler). Substitute your database password locally and URL-encode reserved characters if required.
3. Download scripts/backup-database.sh from the reviewed repository commit. Run it from Terminal using bash backup-database.sh. The script prompts without echoing the URI, writes into a private folder under your home directory, and performs only logical dumps.
4. Confirm all three commands succeed, all files are nonempty, and the SHA256 verification succeeds. A failure can leave partial files: do not treat those as a complete backup.
5. Protect the folder with device encryption and maintain an encrypted off-device copy. SQL dumps can include private member data, Auth data, and sensitive configuration. Do not commit, email or upload them to public/cloud-shared locations.

## Recovery verification (required before the security migrations)
- A logical dump and checksum do not prove a working restore. Use an isolated local recovery environment, never the live project, to restore and compare schema, catalog and member record counts, sample relationships, policies, functions, triggers and authentication behavior. This is a database recovery exercise, not a website test deployment or a separate member testing website.
- Review custom auth/storage schema changes, migration history, extensions, project settings, Auth configuration, storage objects, external services and Vault encryption requirements. Supabase's standard dumps alone do not cover every project setting or external file. Export those separately as applicable. Restore-related credentials and root encryption keys must remain private.
- Record backup timestamp, file sizes, checksum pass/fail, and restore verification result. Share only this non-sensitive status, not the backup itself.
- Until recovery is verified, do not apply the pending migrations or enable the dedicated production test account.
- Official references: https://supabase.com/docs/guides/platform/backups and https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore .

The three separate dumps are not one atomic snapshot. Avoid concurrent schema changes and schedule the export during a quiet period; for strict point-in-time consistency use a supported consistent recovery method. A mocked script regression check verifies the local output/error paths without accessing Supabase or producing a real backup. The administrator Recovery page links to the owner-run script and checklist after release.

Use an up-to-date Supabase CLI supporting --remote=<connection URL>, as described by the current official CLI documentation. The regression fixture uses synthetic credentials and a mocked CLI, not a real project connection. A historical test blob matched the secret scanner; only its exact immutable hash and the database URL pattern are exempted after review.
