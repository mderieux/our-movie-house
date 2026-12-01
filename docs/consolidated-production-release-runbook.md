# Consolidated production release runbook — 2026-12-01

Status: preparation only. Do not execute this runbook until the owner confirms a recoverable backup and authorizes the consolidated production release. No preview deployment, paid upgrade, or test-account provisioning is included.

## Gate 1 — freeze and backup

- Record the exact candidate and current main commit, active production deployment ID, applied migration history and aggregate counts of existing profiles, ratings, movies, ownership records and awards. Verify no unexpected concurrent changes.
- On the owner's computer run the existing reviewed `scripts/backup-database.sh` using the correct project connection and a private local folder. Confirm all three exports and checksums; verify recoverability through an isolated local restore with the required managed-schema/Auth dependencies. Do not upload backups or connection strings. A checksum or simulated script test is not a restore test.
- Require successful CI for the exact final candidate: locked dependency audit, history scan, source tests, importer, privacy and library fixture tests, backup simulation and production build. The connector has not yet returned a workflow for the latest documentation/security commits. Prior workflow 46632137381 passed but does not establish final-candidate readiness.

## Gate 2 — ordered migrations

Recheck live definitions and migration history immediately before execution. Validate the complete sequence on a restored local copy, including the current legacy-rating preservation changes. Use a separate recorded migration for each reviewed script with transaction semantics respected by the migration runner. Stop at the first error; do not rerun partially applied scripts blindly. These are repository filenames, not claims of already applied migration IDs.

| Order | Repository script | Required outcome |
| --- | --- | --- |
| 1 | database/security-least-privilege.sql | Application roles cannot truncate, create triggers or create foreign-key references on public tables. |
| 2 | database/security-profile-input-bounds.sql | Existing profiles satisfy constraints; signup trigger still creates valid profiles. |
| 3 | database/admin-activity-coverage.sql | Metadata-only administrative audit triggers and index; no private member contents logged. |
| 4 | database/test-account-personal-workflows.sql | Install isolation helper, restrictive policies, directory exclusions and reset infrastructure; do not register a user. |
| 5 | database/independent-rating-sharing.sql | Preserve legacy audiences; no automatic public aggregate opt-in; test accounts cannot write preferences. Must follow step 4 because both scripts replace the community aggregate function. |
| 6 | database/family-library-sharing.sql | Membership-bound opt-in and minimal shared projection; initial consent table empty. Must follow step 4. |
| 7 | database/admin-wikidata-character-review.sql | Admin-only source credit import and duplicate prevention. |
| 8 | database/admin-movie-studio-import.sql | Fill-only Wikidata and TMDB metadata; retain publication cutoff. |
| 9 | database/admin-movie-trailers.sql | Reviewed trailer columns and administrator save RPC; preserve existing content. |
| 10 | database/admin-award-discovery.sql | Review-gated pending award records; reject conflicting or duplicate entries. |

Steps 7–10 are independent of the sharing scripts but depend on existing catalog administrator, credit, provider and award schema. Keep new privileged functions restricted and verify direct API access as anonymous and authenticated roles. Test-account reset is intentionally not enabled: set/keep OMH_TEST_ACCOUNT_ENABLED unset or false. A later approved provisioning action must use a fresh isolated account and verify its reset boundaries. Do not register an existing member.

## Gate 3 — database verification before production application deployment

- Compare pre/post counts and confirm original ratings, including historical exceptions, are unchanged. Check public catalog remains pre-1970 unless explicitly authorized through existing policy. Verify the rating summary intentionally excludes non-opted-in and test accounts and retains its three-member threshold.
- Verify RLS and grants, profile creation and editing, admin audit writes, family membership/consent and cross-group isolation, export field projection and limits, ordinary-member denial of admin importer RPCs and safe failure for duplicate or mismatched records. Confirm no unintended changes in active test-account status.
- Record migration IDs, exact SQL revision and results. If a migration fails, stop before deployment; assess transactional rollback and already completed migrations. Do not automatically restore over newer production writes.

## Gate 4 — production only

- Once all gates and approval are satisfied, reconcile main, check the candidate is still current, and release the single reviewed production revision. Verify Vercel READY status, actual production alias and exact commit. Do not create a preview deployment. Keep previous production deployment identified for application rollback; database changes are separate and require a reviewed compatible rollback plan.
- Verify live public home/catalog/search/navigation, mobile and desktop, sign-in and recovery with authorized account, personal ratings and historical scores, family library and rating visibility, collection downloads, member handbook and admin release history. Verify admin tools with authorized non-destructive checks. Do not claim authenticated browser acceptance from an unauthenticated smoke test.
- Record results and deployment ID in the admin release history. Unverified areas remain explicitly open.

## Read-only preflight snapshot — 2026-12-01

- 16 public tables still have at least one of TRUNCATE/TRIGGER/REFERENCES available to anon or authenticated (previous review found 17); recheck at execution.
- Zero current profiles violate proposed input constraints; all three new profile constraints are absent; signup function exists. The expected trigger definition must still be checked.
- All seven administrative activity prerequisite tables exist.
- None of the three trailer columns are installed. Test account registry, rating sharing preference table and family library consent table are absent.
- All public tables have RLS; five informational no-policy notices were verified to deny SELECT and TRUNCATE to application roles. Compromised-password protection is disabled; no paid upgrade authorized.
- Backup recoverability and final candidate CI remain outstanding. No SQL migration, production deployment or real-account provisioning performed.
