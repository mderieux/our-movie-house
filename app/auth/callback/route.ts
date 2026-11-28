
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "../../lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/profile";
  const safeNext = next.startsWith("/") && !next.startsWith("//") && !/[\\\x00-\x20]/.test(next) ? next : "/profile";

  const verifierCookiePresent = request.cookies
    .getAll()
    .some((cookie) => cookie.name.includes("auth-token-code-verifier"));

  console.log("AUTH CALLBACK DIAGNOSTIC:", {
    hasCode: Boolean(code),
    verifierCookiePresent,
  });

  if (code) {
    const supabase = await createClient();
    const { error: exchangeError } =
      await supabase.auth.exchangeCodeForSession(code);

    if (exchangeError) {
      console.error("AUTH CODE EXCHANGE FAILED:", {
        name: exchangeError.name,
        message: exchangeError.message,
        status: exchangeError.status,
        code: exchangeError.code,
      });
    } else {
      console.log("AUTH CODE EXCHANGE SUCCEEDED");

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (safeNext === "/reset-password") {
        if (!user || userError) return NextResponse.redirect(new URL("/forgot-password", origin));
        const jar = await cookies();
        jar.set("omh-recovery-user",user.id,{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:600});
        return NextResponse.redirect(new URL("/reset-password",origin));
      }
      if (user && !userError) {
        const displayName =
          String(user.user_metadata?.display_name ?? "").trim() ||
          String(user.email ?? "").split("@")[0];

        const { error: profileError } = await supabase
          .from("profiles")
          .upsert(
            { id: user.id, display_name: displayName },
            { onConflict: "id", ignoreDuplicates: true }
          );

        if (profileError) {
          console.error("Unable to create member profile:", profileError.message);
          return NextResponse.redirect(
            new URL(
              "/login?error=Your%20email%20was%20confirmed%2C%20but%20your%20profile%20could%20not%20be%20created.%20Please%20sign%20in%20and%20try%20again.",
              origin
            )
          );
        }
      }

      return NextResponse.redirect(new URL(safeNext, origin));
    }
  }

  if (safeNext === "/reset-password") return NextResponse.redirect(new URL("/forgot-password?invalid=link",origin));
  return NextResponse.redirect(
    new URL(
      "/login?error=That%20confirmation%20link%20is%20invalid%20or%20has%20expired.%20Please%20request%20a%20new%20one.",
      origin
    )
  );
}
