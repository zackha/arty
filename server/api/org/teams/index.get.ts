import { admin, meLite } from "~~/server/lib/app";
import { listTeamsWithMembers } from "~~/server/lib/teams";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const a = admin(event);

  return await listTeamsWithMembers(a, me.org_id);
});
