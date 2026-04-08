import { admin, meLite } from "~~/server/lib/app";
import { listTeamsWithMembers } from "~~/server/lib/teams";

export default defineCachedEventHandler(
  async (event) => {
    const me = await meLite(event);
    return await listTeamsWithMembers(admin(event), me.org_id);
  },
  { maxAge: 15, swr: true, getKey: async (event) => (await meLite(event)).org_id, name: "org-teams" },
);
