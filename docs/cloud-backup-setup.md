# Cloud backup setup — staged, not active

Decision (2026-12-06): use a GitHub-hosted runner for database exports and a private Google Drive folder for encrypted archives. No Mac is required for recurring jobs. The folder was created and its unshared status verified; its ID is deliberately not committed here. No production data, project settings, or billing settings were changed.

## One-time owner setup

1. In GitHub repository Settings > Environments, create `cloud-backup`; restrict deployments to main and require owner review for initial manual validation. Do not run unreviewed code with these credentials.
2. In the environment's secrets, set `OMH_BACKUP_DB_URL` to the direct or session-pooler PostgreSQL URL for the existing project with TLS required. Do not use the transaction pooler. Use the minimum permissions that can produce and restore the required roles, schema, auth and application data; verify completeness. Do not share the URL in chat, issues or source code.
3. Generate a dedicated encryption keypair using a trusted owner-controlled environment. Keep the private recovery key and any passphrase in secure storage separate from Drive and GitHub; maintain a separate recovery copy. Set `OMH_BACKUP_PUBLIC_KEY` to the ASCII-armored **public** key only. Verify its fingerprint and practice decrypting a synthetic archive first.
4. Authorize a dedicated Google Drive OAuth client for the backup destination. Prefer a dedicated account or app-scoped folder access; if using a pre-existing folder, confirm the selected OAuth scope actually grants access to it. Do not assume ChatGPT's Drive connection authorizes GitHub. For a personal My Drive account use user OAuth with a refresh token (service accounts cannot own files in personal Drive). Follow the official rclone Drive documentation; do not paste a refresh token into chat. Ensure the authorization is durable and not an expiring test-mode token. Configure a remote named `omh_drive`, verify access with a synthetic encrypted test file, and store its complete configuration only as the environment secret `OMH_BACKUP_RCLONE_CONFIG`. Set `OMH_BACKUP_DRIVE_FOLDER_ID` to the verified private destination folder ID. Verify folder access, no public or group sharing, and that uploaded files stay private.
5. Review the workflow, CLI version and dependency provenance before merging. The workflow is manually triggered, main-only, and currently staged on a separate branch. Review any Actions environment charges or storage quotas before proceeding. The existing local script remains unchanged.

## Validation sequence

- Run the manual workflow on main after the owner completes the secrets setup and reviews the release. It creates roles, schema, and data dumps, verifies local checksums, encrypts the archive to the owner's public key, uploads only ciphertext, and hashes the downloaded ciphertext to verify transfer. No database dumps are committed, attached as Actions artifacts or written to logs. GitHub-hosted runner files are temporary; the job cleans up.
- Verify that the encrypted archive appears in the expected private Drive folder and decrypt it with the separately held recovery key in an access-restricted isolated environment. Verify the enclosed SHA-256 manifest. Three sequential logical dumps are not an atomic point-in-time snapshot; use a quiet window and supported consistent recovery method when required.
- For cloud recovery testing, use a separate ephemeral GitHub-hosted Supabase stack or a separately authorized isolated project, no live email credentials, no outbound notification delivery, and no public browser service. Never point restore commands at production. Prefer synthetic fixtures where possible. For a real backup rehearsal, limit access and dispose of the restored copy at job end.
- Verify database schema, auth and application data, RLS, roles, functions, record counts, and custom auth/storage changes. Separately inventory and back up storage object bytes, configuration, secret recovery material and external services; this logical dump does not capture those completely. Record actual restore evidence before describing the backup as recoverable.
- Run `database/test-account-isolation-extension.sql` and `database/test-account-isolation-regression.sql` on the restored copy per the test-account runbook. Do not activate a production tester until all isolation and recovery gates pass.

## Scheduling and retention (proposed)

After a successful manual backup and a verified restore, enable a daily UTC schedule (proposed 09:00 UTC). Retain seven daily copies, four weekly copies, and twelve monthly copies, subject to storage/privacy review. Do not enable automatic deletion until selection logic and recovery have been tested. Record last success, encrypted file size, checksum, and restore status in the administrator handbook without exposing member data or credentials. Add failure alerts after verifying delivery and access.

## Current status

Drive folder created; cloud export workflow staged for review. No secrets configured by this change, no backup executed, no schedule active, no cloud restore executed, and no production test user activated. Existing Mac recovery process is a fallback until the new cloud process passes the release gates.

References: https://supabase.com/docs/guides/deployment/ci/backups ; https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore ; https://rclone.org/drive/ .
