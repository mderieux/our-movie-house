import Link from "next/link";
import AuthCaptcha from "../components/auth-captcha";
import {turnstileSiteKey} from "../lib/auth-captcha";
import {safeNextPath} from "../lib/auth-redirect";
import BrandLogo from "../components/brand-logo";
import { resendConfirmation, signIn, signUp } from "./actions";

type LoginPageProps = {
  searchParams: Promise<{ error?: string; message?: string; next?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const siteKey=turnstileSiteKey();
  const params = await searchParams;
  const next = safeNextPath(typeof params.next==="string"?params.next:"/profile");

  return (
    <main className="account-page omh-auth-page">
      <div className="account-shell">
        <Link href="/" prefetch={false} className="back-link">← Back to Our Movie House</Link>
        <div className="omh-login-brand"><BrandLogo variant="icon"/></div>
        <div className="eyebrow">Welcome to the community</div>
        <h1>Welcome to Our Movie House</h1>
        <p className="account-intro">
          Create a free account to build your movie profile and take part in our movie-loving community.
        </p>

        {params.error && <p className="account-alert account-error" role="alert">{params.error}</p>}
        {params.message && <p className="account-alert account-success" role="status">{params.message}</p>}

        <nav className="omh-mobile-community-jumps" aria-label="Page sections"><a href="#auth-signin">Sign in</a><Link href="/forgot-password" prefetch={false}>Reset password</Link><a href="#auth-register">Join free</a><a href="#auth-confirmation">Resend email</a></nav><div className="account-grid">
          <section id="auth-signin" className="account-card">
            <h2>Already a member?</h2>
            <p>Sign in to continue to your requested page.</p>
            <p><strong><Link href="/forgot-password" prefetch={false}>Forgot your password?</Link></strong> Reset it by email without signing in. If you already registered, you do not need to create another account.</p>
            <form action={signIn} className="account-form">
              <input type="hidden" name="next" value={next} />
              <label htmlFor="signinEmail">Email address</label>
              <input id="signinEmail" name="email" type="email" inputMode="email" autoCapitalize="none" spellCheck={false} autoComplete="email" required />
              <label htmlFor="signinPassword">Password</label>
              <input id="signinPassword" name="password" type="password" autoComplete="current-password" required />
              <AuthCaptcha siteKey={siteKey}/>
              <button className="button-primary account-submit" type="submit">Sign in</button>
            </form>
          </section>

          <section id="auth-register" className="account-card">
            <h2>Create an account</h2>
            <p>New here? Start with your name, email address, and a password. If you rated movies before joining, register with the same email address you used for those ratings.</p>
            <form action={signUp} className="account-form">
              <input type="hidden" name="next" value={next} />
              <label htmlFor="displayName">Display name</label>
              <input id="displayName" name="displayName" type="text" autoComplete="name" required maxLength={60} />
              <label htmlFor="signupEmail">Email address</label>
              <input id="signupEmail" name="email" type="email" inputMode="email" autoCapitalize="none" spellCheck={false} autoComplete="email" required />
              <label htmlFor="signupPassword">Password</label>
              <input id="signupPassword" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
              <small>Use at least 8 characters.</small>
              <AuthCaptcha siteKey={siteKey}/>
              <button className="button-primary account-submit" type="submit">Create free account</button>
            </form>
          </section>

        </div>

        <section id="auth-confirmation" className="account-card resend-confirmation-card">
          <h2>Didn't receive your confirmation email?</h2>
          <p>Enter the email address you used to register, and we'll send another confirmation link if there's a pending signup.</p>
          <form action={resendConfirmation} className="account-form">
            <input type="hidden" name="next" value={next} />
            <label htmlFor="resendEmail">Registration email address</label>
            <input id="resendEmail" name="email" type="email" inputMode="email" autoCapitalize="none" spellCheck={false} autoComplete="email" required />
            <AuthCaptcha siteKey={siteKey}/>
              <button className="button-primary account-submit" type="submit">Resend confirmation email</button>
          </form>
        </section>
      </div>
    </main>
  );
}
