import { serverSupabaseClient } from "#supabase/server";
import { bad } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const { error } = await (await serverSupabaseClient(event)).rpc("touch_last_seen");
  if (error) throw bad(400, error.message);
  return { ok: true };
});
