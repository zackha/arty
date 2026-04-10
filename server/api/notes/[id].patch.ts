import { serverSupabaseClient } from "#supabase/server";
import { bad, body, meLite, mustUid } from "~~/server/lib/app";
import { UpdateNoteSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const b = await body(event, UpdateNoteSchema);
  const supa = await serverSupabaseClient(event);

  const id = event.context.params?.id as string;

  const { data, error } = await supa
    .from("notes")
    .update({
      body: b.body,
      color: b.color,
      updated_at: new Date().toISOString(),
    })
    .eq("org_id", me.org_id)
    .eq("user_id", uid)
    .eq("id", id)
    .select("id, body, color, created_at, updated_at")
    .maybeSingle();

  if (error) throw bad(400, error.message);
  if (!data) throw bad(404, "Note not found");

  return data;
});
