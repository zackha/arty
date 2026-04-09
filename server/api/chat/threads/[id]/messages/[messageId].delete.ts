import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";
import { removeStoragePaths } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const threadId = event.context.params?.id;
  const messageId = event.context.params?.messageId;
  if (!threadId || !messageId) throw bad(400, "Missing params");

  const supa = await serverSupabaseClient(event);
  const { data: message, error: messageErr } = await supa.from("chat_messages").select("id, author_id, attachments").eq("id", messageId).eq("thread_id", threadId).maybeSingle();

  if (messageErr) throw bad(400, messageErr.message);
  if (!message) throw bad(404, "Message not found");
  if (message.author_id !== uid) throw bad(403, "Forbidden");

  const admin = serverSupabaseServiceRole(event);
  await removeStoragePaths(
    admin.storage,
    "chat-attachments",
    ((message.attachments as Array<{ path?: string | null }> | null) || []).map((attachment) => attachment.path),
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
