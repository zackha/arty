import { serverSupabaseClient } from "#supabase/server";
import { bad } from "~~/server/lib/app";
import { shouldInvalidateCache, uidCacheKey } from "~~/server/utils/cache";

export default defineCachedEventHandler(
  async (event) => {
    const supa = await serverSupabaseClient(event);
    const { data, error } = await supa.rpc("list_notes");
    if (error) throw bad(400, error.message);
    return data ?? [];
  },
  { maxAge: 60, swr: true, getKey: uidCacheKey, name: "notes", shouldInvalidateCache, varies: ["X-Invalidate-Cache"] },
);
