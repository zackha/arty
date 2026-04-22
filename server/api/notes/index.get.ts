import { serverSupabaseClient } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

export default defineCachedEventHandler(
  async (event) => {
    const supa = await serverSupabaseClient(event);
    const { data, error } = await supa.rpc("list_notes");
    if (error) throw bad(400, error.message);
    return data ?? [];
  },
  {
    maxAge: 60,
    name: "notes",
    swr: true,
    getKey: mustUid,
  },
);
