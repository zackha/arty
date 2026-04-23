import { serverSupabaseClient } from "#supabase/server";
import { bad, body, mustUid } from "~~/server/lib/app";
import { UpdateNoteSchema } from "~~/server/utils/schemas";
import { invalidateUserCaches } from "~~/server/utils/cache";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const b = await body(event, UpdateNoteSchema);
  const id = event.context.params?.id as string;
  const supa = await serverSupabaseClient(event);
  const { data, error } = await supa.rpc("update_note", { p_id: id, p_body: b.body, p_color: b.color });
  if (error) throw bad(400, error.message);
  if (!data?.[0]) throw bad(404, "Note not found");
  await invalidateUserCaches(uid, "notes");
  return data[0];
});
