// server/api/chat/threads/[id]/messages.get.ts
import { bad } from "~~/server/lib/app";
import { addSignedChatMessageAttachments, requireChatThread } from "~~/server/lib/chat";

export default defineEventHandler(async (event) => {
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const { supa, admin, thread } = await requireChatThread(event, threadId);

  const { data, error } = await supa
    .from("chat_messages")
    .select("id, author_id, body, attachments, created_at")
    .eq("org_id", thread.org_id)
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true });

  if (error) throw bad(400, error.message);

  return await addSignedChatMessageAttachments(admin.storage, data ?? []);
});
