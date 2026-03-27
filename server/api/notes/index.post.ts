import { admin, bad, body, meLite, mustUid } from "~~/server/lib/app";
import { CreateNoteSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const b = await body(event, CreateNoteSchema);
  const a = admin(event);

  const now = new Date().toISOString();

  const { data, error } = await a
    .from("notes")
    .insert({
      org_id: me.org_id,
      user_id: uid,
      body: b.body ?? "",
      color: b.color ?? "#FEF3C7",
      created_at: now,
      updated_at: now,
    })
    .select("id, body, color, created_at, updated_at")
    .single();

  if (error) throw bad(400, error.message);

  return data;
});
