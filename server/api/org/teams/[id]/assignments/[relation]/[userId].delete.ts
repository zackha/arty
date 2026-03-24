import { admin, bad, mustManager } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);
  const teamId = event.context.params?.id;
  const relation = event.context.params?.relation;
  const userId = event.context.params?.userId;

  if (!teamId) throw bad(400, "Missing team id");
  if (relation !== "member" && relation !== "supervisor") throw bad(400, "Missing relation");
  if (!userId) throw bad(400, "Missing user id");

  const a = admin(event);

  const { data: team, error: teamErr } = await a.from("teams").select("id").eq("org_id", me.org_id).eq("id", teamId).maybeSingle();
  if (teamErr) throw bad(400, teamErr.message);
  if (!team) throw bad(404, "Team not found");

  const { error } = await a.from("team_assignments").delete().eq("org_id", me.org_id).eq("team_id", teamId).eq("user_id", userId).eq("relation", relation);
  if (error) throw bad(400, error.message);

  return { ok: true };
});
