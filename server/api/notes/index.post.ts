import { serverSupabaseClient } from "#supabase/server";
import { bad, body, mustUid } from "~~/server/lib/app";
import { CreateNoteSchema } from "~~/server/utils/schemas";
import { invalidateUserCaches } from "~~/server/utils/cache";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const b = await body(event, CreateNoteSchema);
  const supa = await serverSupabaseClient(event);
  const { data, error } = await supa.rpc("create_note", { p_body: b.body ?? "", p_color: b.color });
  if (error) throw bad(400, error.message);
  await invalidateUserCaches(uid, "notes");
  return data?.[0];
});
