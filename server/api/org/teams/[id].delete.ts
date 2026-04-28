import { serverSupabaseClient } from "#supabase/server";
import { bad, mustManager } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  await mustManager(event);
  const id = event.context.params?.id;
  if (!id) throw bad(400, "Missing team id");
  const supa = await serverSupabaseClient(event);
  const { error } = await supa.rpc("delete_team", { p_team_id: id });
  if (error) throw bad(error.code === "P0002" ? 404 : error.code === "42501" ? 403 : 400, error.message);
  return { ok: true };
});
