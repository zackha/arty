// server/api/chat/threads/[id]/messages.post.ts
import { body, bad } from "~~/server/lib/app";
import { addSignedChatMessageAttachments, requireChatThread } from "~~/server/lib/chat";
import { CreateChatMessageSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const { uid, admin, thread } = await requireChatThread(event, threadId);
  const payload = await body(event, CreateChatMessageSchema);
  const text = payload.body?.trim() || "";
  const attachments = payload.attachments ?? [];
  const messageId = payload.id ?? crypto.randomUUID();
  if (!text && !attachments.length) throw bad(400, "Empty message");
  if (
    attachments.some((attachment) => {
      const parts = attachment.path?.split("/") ?? [];
      return parts.length !== 4 || parts[0] !== thread.org_id || parts[1] !== threadId || parts[2] !== messageId || !parts[3];
    })
  )
    throw bad(400, "Invalid attachment path");
  const { data: inserted, error: insErr } = await admin
    .from("chat_messages")
    .insert({
      id: messageId,
      org_id: thread.org_id,
      thread_id: threadId,
      author_id: uid,
      body: text,
    })
    .select("id, author_id, body, created_at")
    .single();

  if (insErr) throw bad(400, insErr.message);

  const rows = attachments.map((attachment) => ({ ...attachment, org_id: thread.org_id, thread_id: threadId, message_id: inserted.id, uploader_id: uid }));
  if (rows.length) {
    const { error: attachmentErr } = await admin.from("chat_message_attachments").insert(rows);
    if (attachmentErr) {
      await admin.from("chat_messages").delete().eq("id", inserted.id);
      throw bad(400, attachmentErr.message);
    }
  }

  await admin.from("chat_threads").update({ last_message_at: inserted.created_at }).eq("org_id", thread.org_id).eq("id", threadId);

  return (await addSignedChatMessageAttachments(admin.storage, [inserted], rows))[0];
});
