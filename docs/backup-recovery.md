# Backup and recovery runbook

## Scope and current baseline

Production uses Supabase project vybdircfqajodsrtkyrv and GitHub repository mderieux/our-movie-house. Vercel hosts the application. As of the November 29, 2026 read-only audit, the database contained 58 public tables, 87 films, 437 people, 516 award records, 98 ratings, 3 profiles and no Supabase Storage objects. The database size was about 20 MB. Counts are a historical reference, not a fixed restore target.

## Backups

1. In Supabase, open Database > Backups. Confirm the current subscription, most recent completed backup, retention and available restore options. Do not assume backup availability from project health.
2. If managed backups are unavailable, arrange regular logical exports using the supported Supabase CLI database dump and recovery workflow. Store encrypted copies outside the project, with restricted access. Never commit database dumps, private user records, or connection credentials to GitHub.
3. Before schema changes, bulk catalog edits and production releases, verify a fresh recoverable backup. Keep the previous stable Git commit and Vercel production deployment identifier.
4. Keep separate protected records of environment variable names, authentication redirect settings, email configuration, DNS, access control, extensions and scheduled jobs; store secret values only in a secure password manager. Database backups may omit configuration, role passwords and storage object contents.
5. If Storage is added, back up object contents and metadata independently. External artwork URLs are not local backups; preserve the source and licensing records, not unauthorized copies.
6. Proposed baseline: daily backups, seven-day retention, an additional weekly copy for four weeks, subject to owner approval, privacy retention requirements and available plan. Verify backup timestamps and record failures without exposing personal data.

## Recovery rehearsal

- Use an isolated non-production project or local environment with appropriate access restrictions. Never restore over production merely to test a backup. Obtain approval before creating billable resources.
- Follow the current Supabase backup/restore guide: https://supabase.com/docs/guides/platform/backups and its linked CLI migration instructions.
- Verify record counts and representative relationships, foreign keys, RLS, grants, functions, authentication, rating score calculations and image licensing metadata. Test with controlled accounts, not real member email recipients.
- Keep outbound email disabled in the isolated environment to prevent duplicate notifications. Never connect a test deployment to restored real user data without access restrictions.
- Record the restore timestamp, actual data loss window, time to recover, results and unresolved problems. Destroy test copies securely when no longer needed.

## Production incident

1. Identify whether the problem is application code, database data, authentication, email or hosting. Avoid speculative changes.
2. For an application-only regression, confirm the previous healthy Vercel deployment and database compatibility. Rollback only with authorization. An application rollback does not restore database contents.
3. For data loss, preserve the current state and collect incident evidence before considering a restore. Identify the correct restore point, expected lost changes, downtime and impact. Obtain explicit owner approval for any production restore.
4. Prefer narrowly scoped validated repairs when safe; otherwise rehearse recovery separately. Verify catalog, account permissions, ratings, notifications, backups and public routes after recovery.
5. Review runtime errors, confirm the production domain, and document the incident and corrective actions.

## Verification status

Database connectivity and baseline counts have been verified. Available backup timestamps, actual backup retention, and a restore rehearsal have not been verified through the available connector. The owner must check the Supabase backup dashboard and arrange protected exports if necessary. This document is not itself a backup.
