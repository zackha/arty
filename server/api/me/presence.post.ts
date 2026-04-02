import { serverSupabaseClient } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const id = await mustUid(event);
  const supa = await serverSupabaseClient(event);

  const { error } = await supa.from("users").update({ last_seen_at: new Date().toISOString() }).eq("auth_user_id", id);

  if (error) throw bad(400, error.message);
  return { ok: true };
});
