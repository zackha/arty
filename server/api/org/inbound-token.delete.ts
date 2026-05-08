import { serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustManager } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);
  const { error } = await serverSupabaseServiceRole(event).from("organizations").update({ inbound_email_token: null, inbound_token_user_id: null }).eq("id", me.org_id);
  if (error) throw bad(400, error.message);
  return { ok: true };
});
