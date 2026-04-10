import { serverSupabaseClient } from "#supabase/server";
import { bad, meLite, mustUid } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const supa = await serverSupabaseClient(event);

  const { data, error } = await supa
    .from("notes")
    .select("id, body, color, created_at, updated_at")
    .eq("org_id", me.org_id)
    .eq("user_id", uid)
    .order("created_at", { ascending: false });

  if (error) throw bad(400, error.message);

  return data ?? [];
});
