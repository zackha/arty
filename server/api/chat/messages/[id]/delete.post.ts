// server/api/chat/messages/[id]/delete.post.ts
import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { mustUid, bad } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const supa = await serverSupabaseClient(event);
  const admin = serverSupabaseServiceRole(event);

  const messageId = event.context.params?.id;
  if (!messageId) throw bad(400, "Missing message id");

  // mesaj bana mı ait?
  const { data: msg, error: mErr } = await supa.from("chat_messages").select("id, author_id").eq("id", messageId).maybeSingle();

  if (mErr) throw bad(400, mErr.message);
  if (!msg) throw bad(404, "Message not found");
  if (msg.author_id !== uid) throw bad(403, "Not allowed");

  // soft delete
  const { error } = await admin.from("chat_messages").update({ deleted_at: new Date().toISOString() }).eq("id", messageId);

  if (error) throw bad(400, error.message);

  return { ok: true };
});
