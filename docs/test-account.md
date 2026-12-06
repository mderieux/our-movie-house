# Production test account (personal workflows)

This is a normal email/password account on the existing deployed Our Movie House site, not a separate website. The SQL and UI are staged; DO NOT create or distribute a usable test login until isolation has been verified.

## Release gates

1. Verify a recoverable backup. Review database/test-account-personal-workflows.sql against the deployed schema, especially the broad trigger coverage, function privileges, any new tables and all aggregate/read RPCs.
2. Apply and test the migration in a transaction or controlled database environment first. Run the existing admin authorization checks. Confirm anonymous/regular-member reset calls fail. Verify private function/schema grants and that the migration can be rolled back.
3. Use Supabase Auth's supported admin workflow to create a fresh, dedicated account with an owner-controlled email. Do not reuse an existing member or administrator. Do not put credentials or actual user UUIDs into this public repository.
4. Before anyone signs in, the database operator verifies the fresh UUID is not an administrator and has no member activity, then registers that UUID in omh_private.test_accounts. Never expose registry writes to application roles. Verify its profile is private and email discovery is off.
5. Deploy the matched app release. Sign in as the dedicated account, make a rating, edit it, add collection/watchlist/diary items, and run reset. Verify the login remains valid and all personal records clear, including rating history.
6. From a genuine member and anonymous session, verify that test ratings do not change community counts or averages, and test profile, reviews and lists are not exposed. Compare genuine member records before and after reset. Confirm social/community RPCs cannot change shared records, even when called directly. Check outbound email, search/directory, notification paths, and whether a real member can target the test identity; resolve any gaps before activation.
7. Check concurrent writes, reset behavior, and browser sessions. Keep test credentials private and sign out before switching back to the administrator account.

## Scope

Personal ratings, collection, personal lists, diary, watchlist, profile and password/login workflows can be tested after approval. Reset preserves email/password credentials and clears personal application data. The first version deliberately blocks shared writes such as nominations, votes, group/classroom creation and invitations. Full community workflow testing requires a separate isolation design; no promise is made that the current staged code safely supports those workflows. New tables/RPCs must be reviewed before any future release. A full onboarding/login reset requiring a new auth identity is a separate operation.

## Status

Staged code only. No account created, no SQL applied, no credentials issued. Integrated rollback-only database checks and clean build completed. Live sign-in, browser, concurrency and end-to-end isolation checks remain pending. Do not activate until all applicable release gates pass.

## Integrated validation — 2026-11-30
All four staged migrations (least privilege, profile constraints, admin activity coverage and test-account isolation) were combined in one rollback-only transaction with the saved test-account regression script. Identity checks, ordinary-member reset denial, test rating/history/watchlist, unchanged community summary, shared write denial, other-member visibility denial, multiple owned editions, private titles, lists, diary and account preference reset passed. Post-rollback inspection confirmed 3 profiles, 98 ratings, no synthetic Auth users, no active test registry and 17 original authenticated TRUNCATE grants (migration not applied). Build workflow 46500054315 passed, including eight tests. A recoverable database backup is still required before applying migrations or creating the dedicated test login. Account provisioning must use a fresh owner-controlled email; never use a real member or administrator account.

Code-only release: leave OMH_TEST_ACCOUNT_ENABLED unset. Do not provision or enable the account until recoverable backup, isolation migration, registration, and verification are complete. The route and action both deny access while disabled.

After a successful reset, the server attempts to refresh the Auth session and clears the legacy feature-preference cookie. If refresh fails, the interface distinguishes the completed reset from the session refresh failure and asks the tester to sign out and back in. Browser session and concurrent-write behavior still require validation before enabling the account.


## Production readiness audit — 2026-12-06

Activation work restarted. Read-only checks against the live Our Movie House database confirmed the private test-account registry and eligibility/reset RPCs are installed, together with the write-guard trigger on 66 public tables. The registry has **zero entries**. The reset route remains protected by both `OMH_TEST_ACCOUNT_ENABLED=true` and the database eligibility check; the production flag has not been independently verified in this audit. No Auth identity was provisioned or existing member modified.

**New release blocker:** 26 public base tables have no `guard_test_write` trigger. This does not by itself prove that a tester can write to them (RLS and RPC checks may already deny access), but coverage must be verified before activation. The uncovered tables are:

- omh_classic_suggestions, omh_direct_email_outbox, omh_direct_email_preferences, omh_direct_messages, omh_dm_preferences, omh_dm_settings
- omh_external_guest_credentials, omh_external_invitation_delivery, omh_external_invitation_suppressions, omh_external_movie_night_guests
- omh_family_message_preferences, omh_family_messages, omh_family_nomination_votes, omh_family_nominations, omh_film_experiences, omh_film_trivia
- omh_group_announcements, omh_group_email_preferences, omh_group_recommendations, omh_handbook_snapshots, omh_message_reports, omh_movie_night_cohosts
- omh_photo_permission_queue, omh_rating_sharing_preferences, omh_star_treats, omh_welcome_email_deliveries

Next: review grants, RLS, direct and security-definer RPC access, recipient targeting and outbound notifications for these tables; extend protections where necessary; test against a recoverable isolated copy and recheck community aggregates. Then provision a fresh non-admin account through the supported Supabase Auth admin workflow using an owner-controlled email, register it before sign-in, and verify reset and login before enabling the feature. Keep family/classroom/shared writes disabled for the initial production test identity; multi-user tests need a separately isolated environment. No activation, credential distribution or real member data changes in this audit.

### Isolation extension staged — 2026-12-06

All 26 previously uncovered tables have RLS enabled; 10 grant authenticated users at least one direct INSERT, UPDATE or DELETE privilege (subject to RLS). The remaining tables still require guards because privileged functions may write to them. `database/test-account-isolation-extension.sql` now stages the existing test actor guard for every uncovered table and separate recipient/email guards on six tables. Source inventory was fetched back from GitHub and compared with the live catalog: 26 missing tables, 26 matched, 0 unmatched. The migration includes a fail-closed coverage assertion. It has not been applied or executed; a verified recovery copy and behavioral tests remain release gates. In particular check server-side direct email and welcome delivery code for handling skipped inserts; review other privileged read/write functions and external email paths. No production data or account settings changed.

### Regression preparation — 2026-12-06

Live read-only checks confirmed 92 public base tables, zero registered test accounts, six profiles and 111 ratings at audit time; registry INSERT/UPDATE/DELETE privileges are denied to authenticated members and anonymous reset execution is denied. The live community summary definition excludes test accounts and uses two decimal places and the three-member minimum. All five existing test-read policies remain installed; member directory and member search use identity filters that exclude test identities from other members.

Added `database/test-account-isolation-regression.sql`: a rollback-only psql suite for a recovered, email-disabled, non-production database with two fresh synthetic Auth identities. It checks actor and recipient trigger coverage, registry permissions, direct-message denial, personal ratings and watchlist, community summary invariance, profile/rating invisibility, normal-member reset denial, welcome delivery suppression, and reset preservation of the login and other members' ratings. The file is saved, not executed. This suite does not replace full browser, email sender, reset concurrency, other shared RPC or storage checks.

No Supabase development branch exists and this connector does not expose backup timestamps or restore verification. No billable branch was created, no production DDL applied, no credentials issued. A current verified recovery copy is the next gate; do not describe the staged tests as passed until executed. The earlier December 1 local recovery rehearsal is historical, not verification of a current backup.
