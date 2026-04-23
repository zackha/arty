import { serverSupabaseClient } from "#supabase/server";
import { bad, meLite } from "~~/server/lib/app";

export default defineCachedEventHandler(
  async (event) => {
    const supa = await serverSupabaseClient(event);
    const { data, error } = await supa.rpc("get_workspace").maybeSingle();
    if (error) throw bad(400, error.message);
    return { organization: data?.organization ?? null, users: data?.users ?? [] };
  },
  { maxAge: 60 * 15, swr: true, getKey: async (event) => (await meLite(event)).org_id.replace(/-/g, ""), name: "org" },
);
