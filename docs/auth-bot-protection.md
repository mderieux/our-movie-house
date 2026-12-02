# Auth bot protection (Cloudflare Turnstile)
Status: prepared, not active until production keys and Supabase enforcement are configured.
No additional package or paid service required. Do not commit the Turnstile secret.
1. In Cloudflare Turnstile create a Managed widget allowing www.ourmoviehouse.com, ourmoviehouse.com and our-movie-house.vercel.app (existing fallback). No DNS transfer is necessary.
2. Set TURNSTILE_SITE_KEY (public widget site key only) in Vercel Production. Do not put the secret in Vercel client variables or GitHub.
3. Build and release the reviewed source to production; confirm widgets render and generate tokens on sign-in, registration, confirmation resend, and password recovery. Test mobile too. The site key by itself does NOT enforce CAPTCHA at the Supabase endpoint.
4. In Supabase Auth > Bot and Abuse Protection enable CAPTCHA, select Turnstile, and enter the secret directly in the dashboard. Keep email confirmation enabled. Review Auth rate limits; do not increase them just to bypass challenges.
5. Verify direct anonymous Auth requests with absent or invalid CAPTCHA fail; confirm legitimate registration with an authorized test email, email confirmation, sign-in, resend and password reset. Never log tokens or credentials. A CAPTCHA cannot eliminate all bots.
6. If a configuration issue prevents legitimate auth, disable CAPTCHA in Supabase first, then remove the site key and redeploy the last known working code. Do not disable email confirmation.
Cloudflare privacy notice: disclose use of Turnstile for security in public privacy policy before activation.
Docs: https://supabase.com/docs/guides/auth/auth-captcha and https://developers.cloudflare.com/turnstile/
