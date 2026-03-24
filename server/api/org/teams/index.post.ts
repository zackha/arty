import { admin, bad, body, mustManager } from "~~/server/lib/app";
import { CreateTeamSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);
  const b = await body(event, CreateTeamSchema);
  const a = admin(event);

  const { data, error } = await a.from("teams").insert({ org_id: me.org_id, name: b.name }).select("id, name, created_at").single();

  if (error) throw bad(400, error.message);

  const supervisorIds = [...new Set(b.supervisorIds)];
  if (supervisorIds.length) {
    const { data: users, error: usersErr } = await a.from("users").select("auth_user_id").eq("org_id", me.org_id).in("auth_user_id", supervisorIds);

    if (usersErr) throw bad(400, usersErr.message);
    if ((users ?? []).length !== supervisorIds.length) throw bad(400, "Invalid supervisor selection");
  }

  const memberIds = [...new Set(b.memberIds)];

  if (memberIds.length) {
    const { data: members, error: membersErr } = await a.from("users").select("auth_user_id").eq("org_id", me.org_id).in("auth_user_id", memberIds);

    if (membersErr) throw bad(400, membersErr.message);
    if ((members ?? []).length !== memberIds.length) throw bad(400, "Invalid member selection");
  }

  if (supervisorIds.length) {
    const { error: supervisorErr } = await a
      .from("team_assignments")
      .insert(supervisorIds.map((userId) => ({ org_id: me.org_id, team_id: data.id, user_id: userId, relation: "supervisor" })));

    if (supervisorErr) throw bad(400, supervisorErr.message);
  }

  if (memberIds.length) {
    const { error: memberErr } = await a.from("team_assignments").insert(memberIds.map((userId) => ({ org_id: me.org_id, team_id: data.id, user_id: userId, relation: "member" })));

    if (memberErr) throw bad(400, memberErr.message);
  }

  return data;
});
