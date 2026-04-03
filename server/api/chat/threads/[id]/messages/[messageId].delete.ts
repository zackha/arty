import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const threadId = event.context.params?.id;
  const messageId = event.context.params?.messageId;
  if (!threadId || !messageId) throw bad(400, "Missing params");

  const supa = await serverSupabaseClient(event);
  const { data: message, error: messageErr } = await supa.from("chat_messages").select("id, author_id").eq("id", messageId).eq("thread_id", threadId).maybeSingle();

  if (messageErr) throw bad(400, messageErr.message);
  if (!message) throw bad(404, "Message not found");
  if (message.author_id !== uid) throw bad(403, "Forbidden");

  const admin = serverSupabaseServiceRole(event);
  const { error } = await admin.from("chat_messages").delete().eq("id", messageId).eq("thread_id", threadId);
  if (error) throw bad(400, error.message);

  return { ok: true };
});
