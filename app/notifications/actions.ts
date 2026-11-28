"use server";
import { createClient } from "../lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
export async function markNotificationsRead(form: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const id = String(form.get("id") ?? "");
  if (id !== "all" && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) redirect("/notifications?error=Invalid%20notification");
  let update = supabase.from("member_notifications").update({read_at:new Date().toISOString()}).eq("user_id",user.id).is("read_at",null);
  if (id !== "all") update = update.eq("id",id);
  const { error } = await update;
  if (error) redirect("/notifications?error=Unable%20to%20mark%20notifications%20read");
  revalidatePath("/", "layout");
  redirect("/notifications");
}
