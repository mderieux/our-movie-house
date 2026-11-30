# Production launch checklist

## Required operator configuration

Do not commit, log, paste into chat, or expose server secrets as NEXT_PUBLIC variables.

- Vercel project: our-movie-house. Current verified origin: https://our-movie-house.vercel.app.
- In Vercel Environment Variables, set SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY and CRON_SECRET as sensitive production-only variables. Keep the public Supabase URL and publishable key configured.
- Verify the Resend sending domain and the configured sender (default: no-reply@auth.ourmoviehouse.com). Do not reuse an unrelated provider credential.
- Generate CRON_SECRET with a cryptographically secure random generator in a trusted local environment or password manager.
- Deploy once after production configuration and staged changes have been reviewed.
- Have a consenting administrator opt into monthly ballot emails at /notifications. Verify a controlled ballot phase change and confirm both website and email delivery. Do not advance or delete an existing ballot merely to test delivery.
- Check email retries through the authorized cron route and Vercel logs. Do not send credentials in URLs.
- Configure leaked password protection in Supabase Auth if the plan supports it.

## Custom domain

- Add ourmoviehouse.com and www.ourmoviehouse.com in Vercel's project Domains page.
- Use the exact DNS records Vercel displays at the time of configuration. Do not overwrite Resend/auth mail records or transfer nameservers without reviewing the entire DNS zone.
- Choose the canonical host and redirect the other host to it; verify both DNS and HTTPS.
- Set SITE_URL to the verified canonical HTTPS origin. Update Supabase Auth Site URL and permitted callback URLs, retaining the existing Vercel URL if needed for continuity.
- Test confirmation and password reset links with a consenting test account, and check the canonical URL and sitemap.

## Release checks

- Verify the exact preview commit and build status.
- Run npm run test:smoke against an accessible deployment origin; Vercel protection may require authorized access.
- Test actual mobile/desktop navigation, admin image discovery and approval, signup, confirmation, password reset, privacy, friends, family groups, and ballots with authorized test accounts.
- Review privacy policy, terms and copyright reporting details with the site owner before publishing.
- Confirm database backup availability and practice recovery into an isolated environment before public launch.
- Confirm production alias and review runtime errors after release.

No credentials, DNS records, email preferences or ballots are modified by this checklist.
