import { admin, meLite } from "~~/server/lib/app";
import { listTeamMembers } from "~~/server/lib/teams";

export default defineCachedEventHandler(
  async (event) => {
    const me = await meLite(event);
    const teamId = event.context.params?.id;
    if (!teamId) return [];
    return await listTeamMembers(admin(event), me.org_id, teamId);
  },
  {
    maxAge: 15,
    swr: true,
    getKey: async (event) => `${(await meLite(event)).org_id}:${event.context.params?.id ?? ""}`,
    name: "team-members",
  },
);
