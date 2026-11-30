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

## Malformed input and export review — 2026-11-30
- Read source for collection/admin CSV parsers, collection import RPC, admin import RPC, collection CSV/XLSX and offline HTML exports, event location display, Commons credit URLs, catalog metadata JSON-LD and monthly email job.
- Imports use typed JSON/database parameters rather than constructing SQL from submitted text; collection import caps rows and payload size, checks formats, quantities, dates and field lengths. Rollback tests passed literal punctuation storage, preview with no writes, duplicate rejection, invalid row rejection, ordinary member admin-import denial and anonymous collection-import denial. These are bounded regression tests, not proof against all injection.
- Collection CSV and gradebook CSV protect formula-like text; XLSX emits inline strings for text; offline HTML escapes record values; JSON-LD replaces less-than characters before inserting script content. Browser and spreadsheet rendering tests remain pending.
- No existing profiles exceeded proposed length limits or failed the preliminary HTTPS scheme check. Staged and rollback-tested database constraints on name, bio and avatar URL so direct API writes cannot bypass length and basic HTTPS restrictions. This does not validate remote image contents or prevent third-party tracking; further image/privacy checks needed.
- Database migration not applied. Verify existing auth signup/profile trigger behavior, validate migration on backup, and run final regression tests before release.

## Supply-chain and credential review — 2026-11-30
- Production Vercel build identifies Next.js 16.4.6. All 12 declared dependencies/devDependencies use latest; no lockfile is committed. Exact installed transitive versions and full vulnerability count are unverified. Do not treat reviewed individual framework advisories as a complete audit.
- Public GitHub repository: no tracked environment files or obvious key files in the staged tree. A credential-pattern check of 12 high-priority source/configuration files found no matches. Scope was selected current files only, not entire history or all files. Client Supabase code references only URL and publishable key; email service-role and Resend access are in server-only module; TMDB token also server-only. Vercel environment metadata reviewed without decryption. Secret scanning settings/history coverage unverified.
- Added .gitignore for local environment/key/build files and an isolated, read-only standard GitHub runner dependency audit; no Vercel deployment, no production secrets and no automatic fixes. If no lockfile exists the audit resolves current versions and cannot establish the exact deployed package tree. Before production release, review resolved versions, pin direct dependencies, commit the genuine generated lockfile, rerun audit and build using npm ci. Do not fabricate a lockfile or apply forced automatic upgrades. Full history secret scan and rotation if any real exposure is identified remain required.
