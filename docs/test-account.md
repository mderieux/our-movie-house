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
