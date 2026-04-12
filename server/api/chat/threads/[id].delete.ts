import { bad } from "~~/server/lib/app";
import { requireChatThread } from "~~/server/lib/chat";
import { removeStoragePaths } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const { admin, thread } = await requireChatThread(event, threadId);
  const { data: attachments, error: attachmentErr } = await admin.from("chat_message_attachments").select("path").eq("org_id", thread.org_id).eq("thread_id", threadId);
  if (attachmentErr) throw bad(400, attachmentErr.message);

  const { error } = await admin.from("chat_threads").delete().eq("org_id", thread.org_id).eq("id", threadId);
  if (error) throw bad(400, error.message);
  await Promise.all([
    removeStoragePaths(admin.storage, "chat-thread-icons", [thread.icon_path]),
    removeStoragePaths(
      admin.storage,
      "chat-attachments",
      (attachments ?? []).map((attachment) => attachment.path),
    ),
  ]);

  return { ok: true };
});
