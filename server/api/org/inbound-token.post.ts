import { serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustManager, mustUid } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const [me, uid] = await Promise.all([mustManager(event), mustUid(event)]);
  const token = crypto.randomUUID().replace(/-/g, "");
  const { error } = await serverSupabaseServiceRole(event).from("organizations").update({ inbound_email_token: token, inbound_token_user_id: uid }).eq("id", me.org_id);
  if (error) throw bad(400, error.message);
  return { token };
});
