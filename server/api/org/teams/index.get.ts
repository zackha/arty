import { serverSupabaseClient } from "#supabase/server";
import { bad, meLite } from "~~/server/lib/app";

export default defineCachedEventHandler(
  async (event) => {
    const supa = await serverSupabaseClient(event);
    const { data, error } = await supa.rpc("list_teams");
    if (error) throw bad(400, error.message);
    return data ?? [];
  },
  { maxAge: 60 * 15, swr: true, getKey: async (event) => (await meLite(event)).org_id.replace(/-/g, ""), name: "org-teams" },
);
