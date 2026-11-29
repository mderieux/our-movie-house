import type { NextRequest } from "next/server";
import { updateSession } from "./app/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const response=await updateSession(request);
  const privatePrefixes=["/admin","/my-movie-house","/profile","/login","/signup","/auth","/watchlist","/friends","/families","/notifications","/recommendations","/events","/classrooms","/report","/reset-password","/forgot-password","/members","/clubs","/lists","/trivia"];
  if(privatePrefixes.some(p=>request.nextUrl.pathname===p||request.nextUrl.pathname.startsWith(p+"/")))response.headers.set("X-Robots-Tag","noindex, nofollow");
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
