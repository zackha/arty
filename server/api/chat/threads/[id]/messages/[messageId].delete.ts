import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";
import { removeStoragePaths } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const threadId = event.context.params?.id;
  const messageId = event.context.params?.messageId;
  if (!threadId || !messageId) throw bad(400, "Missing params");

  const supa = await serverSupabaseClient(event);
  const { data: message, error: messageErr } = await supa.from("chat_messages").select("id, org_id, author_id").eq("id", messageId).eq("thread_id", threadId).maybeSingle();

  if (messageErr) throw bad(400, messageErr.message);
  if (!message) throw bad(404, "Message not found");
  if (message.author_id !== uid) throw bad(403, "Forbidden");

  const admin = serverSupabaseServiceRole(event);
  const { data: attachments, error: attachmentErr } = await admin.from("chat_message_attachments").select("path").eq("org_id", message.org_id).eq("message_id", messageId);
  if (attachmentErr) throw bad(400, attachmentErr.message);
  await removeStoragePaths(
    admin.storage,
    "chat-attachments",
    (attachments ?? []).map((attachment) => attachment.path),
  );
  const { error } = await admin.from("chat_messages").delete().eq("id", messageId).eq("thread_id", threadId);
  if (error) throw bad(400, error.message);

  const { data: latest, error: latestErr } = await admin
    .from("chat_messages")
    .select("created_at")
    .eq("thread_id", threadId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (latestErr) throw bad(400, latestErr.message);

  const { error: threadErr } = await admin
    .from("chat_threads")
    .update({ last_message_at: latest?.created_at ?? null })
    .eq("id", threadId);
  if (threadErr) throw bad(400, threadErr.message);

  return { ok: true };
});
