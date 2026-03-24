import { admin, bad, body, mustManager } from "~~/server/lib/app";
import { UpdateTeamSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);
  const id = event.context.params?.id;
  if (!id) throw bad(400, "Missing team id");

  const b = await body(event, UpdateTeamSchema);
  const a = admin(event);

  const { data: team, error: teamErr } = await a.from("teams").select("id").eq("id", id).eq("org_id", me.org_id).maybeSingle();
  if (teamErr) throw bad(400, teamErr.message);
  if (!team) throw bad(404, "Team not found");

  const { error } = await a.from("teams").update({ name: b.name }).eq("id", id).eq("org_id", me.org_id);
  if (error) throw bad(400, error.message);

  return { ok: true };
});
