import { serverSupabaseClient } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  await mustUid(event);
  const supa = await serverSupabaseClient(event);
  const { data, error } = await supa.rpc("get_me").maybeSingle();
  if (error) throw bad(400, error.message);
  if (!data) throw bad(404, "User not found");
  return data;
});
