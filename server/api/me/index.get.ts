import { serverSupabaseClient } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  // A lapsed session is 401; 404 means this person has no profile, and the app signs them out on it (useWorkspace.ts).
  await mustUid(event);
  const supa = await serverSupabaseClient(event);
  const { data, error } = await supa.rpc("get_me").maybeSingle();
  if (error) throw bad(400, error.message);
  if (!data) throw bad(404, "User not found");
  return data;
});
