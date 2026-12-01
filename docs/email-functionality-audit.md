# Email functionality audit — 2026-11-30

## Verified configuration and source
- Reviewed production commit b0abf2c72f84bfc20dbf03405c3c8e66752c6bb6. Signup, confirmation resend and recovery invoke Supabase Auth; callback paths are restricted. Generic recovery/resend success notices intentionally prevent account enumeration and are not evidence of delivery.
- Read-only database inspection: three confirmed accounts, no unconfirmed accounts, no accounts with a stored recovery request timestamp. These aggregates do not prove historical or present delivery.
- Monthly outbox table, claim function and ballot-phase trigger exist; aggregate inspection found zero opted-in members and zero pending, provider-accepted or skipped jobs.
- Vercel production environment metadata exposed only the two public Supabase configuration variables, no hidden production variables. Required RESEND_API_KEY, SUPABASE_SERVICE_ROLE_KEY and CRON_SECRET are absent. Monthly sender cannot run as configured. MONTHLY_EMAIL_FROM is optional with a default; verify sender domain. No secrets retrieved or written.
- Vercel schedule runs daily at 14:00 UTC; phase changes can wait nearly a day, and pending older phases are skipped if a ballot advances. Claim limit 20 per invocation, six attempts and seven-day expiry. This is not immediate or guaranteed delivery; review schedule/queue capacity before advertising timely alerts. Avoid paid upgrades without owner approval.
- Current worker marks jobs sent after provider HTTP acceptance, not inbox delivery; no provider message ID persisted or delivery-event verification in this path. Provider idempotency key is used; recipient preference and confirmed address rechecked. Never run cron manually against real member queue as a test.
- Family invitation uses an in-site notification or a shareable link; movie-night invitation writes in-site invitation records. Do not advertise automatic email for these until explicitly implemented and verified; preserve in-site invites and optional opt-in.
- No Resend connector located; Supabase SMTP settings, sender DNS and provider delivery logs not directly verified. No emails sent or member data changed.

## Remaining checklist
1. Owner verifies Resend domain (SPF/DKIM and DMARC alignment), sending activity and Supabase Auth custom SMTP configuration, templates, trusted redirect origins and rate limits. Never paste secrets in chat or commit them.
2. Owner verifies recoverable backup before enabling dedicated resettable member account and pending SQL. Use owner-controlled mailbox only; no shared ballot or invitations to real members for tests.
3. Test signup, resend and confirmation link, sign-in, recovery link, new-password login, expired/reused links and generic responses. Record provider acceptance, delivery, inbox receipt and correct link behavior separately. Use same browser for PKCE flows where needed.
4. Before enabling monthly mail, review privileged worker scope, secret setup, sender configuration, bounded retries, phase changes, opt-out, duplicate prevention, capacity and accurate delivery status. Test using synthetic local fixtures and provider test addresses; ensure no real member mail and no test activity in community aggregates. Owner enters restricted server-side secrets directly in Vercel, then one approved production deployment.
5. Evaluate optional group and watch-night email features separately; retain website-only invitations by default. Add tests for recipient permissions, consent, cancellation and unsubscribe/preferences.
6. Add admin email health summary (configuration presence only, queue counts and age, accepted versus delivered, failures; no email addresses, tokens, or secrets). Update member guide to distinguish available in-site alerts from configured and verified email features.

Status: audit open; no production deployment or database changes requested by this audit.
