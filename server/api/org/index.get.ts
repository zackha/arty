import { serverSupabaseClient } from "#supabase/server";
import { bad } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const supa = await serverSupabaseClient(event);
  const { data, error } = await supa.rpc("get_workspace").maybeSingle();
  if (error) throw bad(400, error.message);
  return { organization: data?.organization ?? null, users: data?.users ?? [] };
});
