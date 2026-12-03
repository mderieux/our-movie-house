import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Server Components cannot write cookies. The root proxy refreshes sessions.
          }
        },
      },
    }
  );
}

// React cache is scoped to the current server render, never shared between requests.
// Keep mutations, route handlers and the session-refresh proxy on their existing auth checks.
export const getRenderUser=cache(async()=>{
 const supabase=await createClient();
 return supabase.auth.getUser();
});
