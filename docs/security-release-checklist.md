# Security release gate — 2026-11-30
Scope: authorized defensive review of production Our Movie House. No destructive live requests, no preview deployments, no paid upgrades without approval.

## Verified
- All 63 public tables have RLS; all seven public views use security_invoker.
- Two public SECURITY DEFINER functions are not executable by anon/authenticated.
- Supabase advisors: five deny-by-default RLS tables without policies (review intentional access); compromised-password protection disabled (Pro feature; no paid upgrade).
- Reviewed source for authenticated collection exports, teacher gradebook export, administrator portrait preview, cron bearer authorization, auth redirects and profile/password actions.
- Found unnecessary TRUNCATE/TRIGGER/REFERENCES grants on 17 public tables for both application roles. Least-privilege migration staged, not applied.
- Staged browser headers, HTTPS-only profile avatar form validation, profile length limits, limited auth diagnostics, gradebook headers and input bounds. Form validation is not database enforcement; verify direct Data API behavior.

## Before release
1. Confirm recoverable backup, review changes, run authorization and regression checks, apply reviewed migration only after approval/gates.
2. Verify actual headers, login, recovery, navigation, downloads, movie trailers and legitimate external images after production deploy. Do not add permissive CSP blindly; design and verify a suitable CSP separately.
3. Verify RLS/column grants and all public/private RPC access for anonymous, ordinary member, two isolated member identities, owner/teacher and admin. Check direct object access and test account isolation.
4. Audit signup and recovery throttling, password policy, CSRF, injection and escaping, CSV exports, untrusted imports, external URLs and payload limits.
5. Inventory installed dependency versions, generate reviewed lockfile, run dependency vulnerability audit, review official security advisories. Scan repository and history for exposed secrets without printing values. Verify only publishable client keys are public.
6. Check MFA on administrator GitHub, Supabase and Vercel accounts, incident response, backups and recovery. No claim of completed penetration test or guaranteed security.
7. Record results, residual risks and blockers, recheck live production after release. Repeat for future changes.

## Cross-account regression results — 2026-11-30
A rollback-only transaction applied the proposed privilege revocation and created two synthetic private member identities. Verified owner creation and read of ratings, editions, private titles, diary, private lists and email preferences; the second identity could not read those private rows or rating history, update the first member's ratings/profile, delete their editions, insert a rating as them, directly read private profile columns or grant itself catalog-admin membership. Anonymous requests to read ratings or ownership rows were denied. The revocation assertion passed. Composite foreign keys also bind list items and private editions to their owners, and classroom submissions to their assignment/classroom. No production changes committed. Scope was database roles and synthetic records, not browser penetration testing.
