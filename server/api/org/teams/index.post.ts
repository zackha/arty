import { admin, bad, body, mustManager } from "~~/server/lib/app";
import { CreateTeamSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);
  const b = await body(event, CreateTeamSchema);
  const a = admin(event);

  const { data, error } = await a.from("teams").insert({ org_id: me.org_id, name: b.name }).select("id, name, created_at").single();

  if (error) throw bad(400, error.message);

  return data;
});
