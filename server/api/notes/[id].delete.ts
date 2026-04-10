import { serverSupabaseClient } from "#supabase/server";
import { bad, meLite, mustUid } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const supa = await serverSupabaseClient(event);

  const id = event.context.params?.id as string;

  const { data, error } = await supa.from("notes").delete().eq("org_id", me.org_id).eq("user_id", uid).eq("id", id).select("id").maybeSingle();

  if (error) throw bad(400, error.message);
  if (!data) throw bad(404, "Note not found");

  return { ok: true };
});
