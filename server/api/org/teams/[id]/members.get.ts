import { admin, meLite } from "~~/server/lib/app";
import { listTeamMembers } from "~~/server/lib/teams";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const teamId = event.context.params?.id;
  if (!teamId) return [];

  const a = admin(event);
  return await listTeamMembers(a, me.org_id, teamId);
});
