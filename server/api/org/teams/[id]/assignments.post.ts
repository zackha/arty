import { serverSupabaseClient } from "#supabase/server";
import { bad, body, mustManager } from "~~/server/lib/app";
import { AddTeamAssignmentSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  await mustManager(event);
  const teamId = event.context.params?.id;
  if (!teamId) throw bad(400, "Missing team id");
  const b = await body(event, AddTeamAssignmentSchema);
  const supa = await serverSupabaseClient(event);
  const { error } = await supa.rpc("upsert_team_assignment", {
    p_team_id: teamId,
    p_user_id: b.userId,
    p_relation: b.relation,
  });
  if (error) throw bad(error.code === "P0002" ? 404 : 400, error.message);
  return { ok: true };
});
