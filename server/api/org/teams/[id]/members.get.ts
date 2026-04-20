import { serverSupabaseClient } from "#supabase/server";
import { bad, meLite } from "~~/server/lib/app";

export default defineCachedEventHandler(
  async (event) => {
    const teamId = event.context.params?.id;
    if (!teamId) return [];
    const supa = await serverSupabaseClient(event);
    const { data, error } = await supa.rpc("list_teams");
    if (error) throw bad(400, error.message);
    return (data ?? []).find((t) => t.id === teamId)?.members ?? [];
  },
  {
    maxAge: 15,
    swr: true,
    getKey: async (event) => `${(await meLite(event)).org_id}:${event.context.params?.id ?? ""}`,
    name: "team-members",
  },
);
