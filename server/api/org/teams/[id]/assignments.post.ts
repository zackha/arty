import { admin, bad, body, mustManager } from "~~/server/lib/app";
import { AddTeamAssignmentSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);
  const teamId = event.context.params?.id;
  if (!teamId) throw bad(400, "Missing team id");

  const b = await body(event, AddTeamAssignmentSchema);
  const a = admin(event);

  const { data: team, error: teamErr } = await a.from("teams").select("id").eq("org_id", me.org_id).eq("id", teamId).maybeSingle();
  if (teamErr) throw bad(400, teamErr.message);
  if (!team) throw bad(404, "Team not found");

  const { data: user, error: userErr } = await a.from("users").select("auth_user_id").eq("org_id", me.org_id).eq("auth_user_id", b.userId).maybeSingle();
  if (userErr) throw bad(400, userErr.message);
  if (!user) throw bad(404, "User not found");

  const { data: existing, error: existingErr } = await a
    .from("team_assignments")
    .select("team_id")
    .eq("org_id", me.org_id)
    .eq("team_id", teamId)
    .eq("user_id", b.userId)
    .eq("relation", b.relation)
    .maybeSingle();

  if (existingErr) throw bad(400, existingErr.message);

  if (!existing) {
    const { error } = await a.from("team_assignments").insert({ org_id: me.org_id, team_id: teamId, user_id: b.userId, relation: b.relation });
    if (error) throw bad(400, error.message);
  }

  return { ok: true };
});
