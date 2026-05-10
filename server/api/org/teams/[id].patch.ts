import { serverSupabaseClient } from "#supabase/server";
import { bad, body, mustManager } from "~~/server/lib/app";
import { UpdateTeamSchema } from "~~/shared/utils/schemas";

export default defineEventHandler(async (event) => {
  await mustManager(event);
  const id = event.context.params?.id;
  if (!id) throw bad(400, "Missing team id");
  const b = await body(event, UpdateTeamSchema);
  const supa = await serverSupabaseClient(event);
  const { error } = await supa.rpc("update_team", { p_team_id: id, p_name: b.name });
  if (error) throw bad(error.code === "P0002" ? 404 : 400, error.message);
  return { ok: true };
});
