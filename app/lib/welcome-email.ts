import "server-only";
import type { User } from "@supabase/supabase-js";
import { guestAdmin } from "./external-guest";

const base = "https://ourmoviehouse.com";
const entities: Record<string,string> = {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, c => entities[c] ?? c);

/** Called only after successful server-side authentication. One durable claim per member. */
export async function sendWelcomeEmail(user: User) {
  if (!user.email || !user.email_confirmed_at || !process.env.RESEND_API_KEY) return;
  const admin = guestAdmin();
  if (!admin) return;
  let claimed = false;
  try {
    const { data, error } = await admin.from("omh_welcome_email_deliveries")
      .upsert({ user_id: user.id, status: "claimed" }, { onConflict: "user_id", ignoreDuplicates: true })
      .select("user_id").maybeSingle();
    if (error) throw new Error("Welcome claim failed");
    if (!data) return;
    claimed = true;
    const firstName = String(user.user_metadata?.display_name ?? "").trim().split(/\s+/)[0].slice(0,60);
    const greeting = firstName ? "Welcome, " + firstName + "!" : "Welcome!";
    const intro = "We're glad you're here. Our Movie House brings generations together through the joy of classic cinema. Discover timeless films, share your favorites, and make meaningful memories with the people you love.";
    const items = [
      ["Explore the movie catalog", "/movies", "Discover films and start your own ratings."],
      ["Make it personal", "/profile", "Build your movie profile and keep track of your favorites."],
      ["Connect with family", "/families", "Share recommendations and create a private family group."],
      ["Plan a movie night", "/events", "Enjoy films together, with discussion, trivia and a touch of classic Hollywood."]
    ];
    const links = items.map(([title,path,description]) => '<li style="margin:0 0 14px"><a style="font-weight:bold;color:#792f3b" href="'+base+path+'">'+escapeHtml(title)+'</a><br>'+escapeHtml(description)+'</li>').join("");
    const html = '<div style="background:#f6f1e7;padding:20px;font-family:Arial,sans-serif;color:#282321"><div style="max-width:560px;margin:auto;background:#fffdf8;padding:24px"><div style="background:#282321;color:#b69a65;padding:20px;text-align:center;font:26px Georgia,serif">Our Movie House</div><h1 style="color:#792f3b;font-family:Georgia,serif">'+escapeHtml(greeting)+'</h1><p>'+escapeHtml(intro)+'</p><h2 style="font-family:Georgia,serif">Make yourself at home</h2><ul style="padding-left:20px">'+links+'</ul><p><a style="display:inline-block;background:#792f3b;color:white;padding:14px 20px;text-decoration:none" href="'+base+'">Visit Our Movie House</a></p><p>Here’s to great films and even better company!</p><p>— The Our Movie House Team</p><hr><p style="font-size:12px">You received this one-time welcome email because you confirmed your Our Movie House membership. <a href="'+base+'/notifications/email">Manage email preferences</a>.</p></div></div>';
    const plain = [greeting,intro,"Make yourself at home:",...items.map(([title,path,description]) => title+" — "+description+" "+base+path),"Here’s to great films and even better company!","— The Our Movie House Team","You received this one-time welcome email because you confirmed your membership. Manage email preferences: "+base+"/notifications/email"].join("\n\n");
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer "+process.env.RESEND_API_KEY, "Content-Type":"application/json", "Idempotency-Key":"omh-welcome-"+user.id },
      body: JSON.stringify({ from: process.env.MONTHLY_EMAIL_FROM || "Our Movie House <no-reply@auth.ourmoviehouse.com>", to: [user.email], subject: "Welcome to Our Movie House!", html, text: plain }),
      signal: AbortSignal.timeout(8000)
    });
    const { error: finishError } = await admin.from("omh_welcome_email_deliveries").update({ status: res.ok ? "sent" : "failed", completed_at: new Date().toISOString() }).eq("user_id",user.id).eq("status","claimed");
    if (!res.ok || finishError) console.error("Welcome email delivery/status failed",res.status);
  } catch {
    // A failed or ambiguous provider request must never interrupt login or be sent again blindly.
    if (claimed) {
      try { await admin.from("omh_welcome_email_deliveries").update({status:"failed",completed_at:new Date().toISOString()}).eq("user_id",user.id).eq("status","claimed"); } catch {}
    }
    console.error("Welcome email could not be completed");
  }
}
