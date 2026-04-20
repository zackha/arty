import { serverSupabaseClient } from "#supabase/server";
import { bad, mustManager } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  await mustManager(event);
  const { id: teamId, relation, userId } = event.context.params ?? {};
  if (!teamId) throw bad(400, "Missing team id");
  if (relation !== "member" && relation !== "supervisor") throw bad(400, "Invalid relation");
  if (!userId) throw bad(400, "Missing user id");
  const supa = await serverSupabaseClient(event);
  const { error } = await supa.rpc("remove_team_assignment", {
    p_team_id: teamId,
    p_user_id: userId,
    p_relation: relation,
  });
  if (error) throw bad(error.code === "P0002" ? 404 : 400, error.message);
  return { ok: true };
});
