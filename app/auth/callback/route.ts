
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "../../lib/supabase/server";
import {safeNextPath} from "../../lib/auth-redirect";
import {sendWelcomeEmail} from "../../lib/welcome-email";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/profile";
  const safeNext = safeNextPath(next);

  if (code) {
    const supabase = await createClient();
    const { error: exchangeError } =
      await supabase.auth.exchangeCodeForSession(code);

    if (exchangeError) {
      console.error("AUTH CODE EXCHANGE FAILED:", {
        name: exchangeError.name,
        status: exchangeError.status,
        code: exchangeError.code,
      });
    } else {

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (safeNext === "/reset-password") {
        if (!user || userError) return NextResponse.redirect(new URL("/forgot-password?invalid=link", origin));
        const jar = await cookies();
        jar.set("omh-recovery-user",user.id,{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:600});
        return NextResponse.redirect(new URL("/reset-password",origin));
      }
      if (user && !userError) {
        const displayName = Array.from(String(user.user_metadata?.display_name ?? "").trim() || String(user.email ?? "").split("@")[0] || "Movie Member").slice(0,60).join("");

        const { error: profileError } = await supabase
          .from("profiles")
          .upsert(
            { id: user.id, display_name: displayName },
            { onConflict: "id", ignoreDuplicates: true }
          );

        if (profileError) {
          console.error("Unable to create member profile:", profileError.code);
          return NextResponse.redirect(
            new URL(
              "/login?error=Your%20email%20was%20confirmed%2C%20but%20your%20profile%20could%20not%20be%20created.%20Please%20sign%20in%20and%20try%20again.",
              origin
            )
          );
        }
        await sendWelcomeEmail(user);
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
