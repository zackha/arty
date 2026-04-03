import { bad } from "~~/server/lib/app";
import { requireChatThread } from "~~/server/lib/chat";
import { removeStoragePaths } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const { admin, thread } = await requireChatThread(event, threadId);
  const { error } = await admin.from("chat_threads").delete().eq("id", threadId);
  if (error) throw bad(400, error.message);
  await removeStoragePaths(admin.storage, "chat-thread-icons", [thread.icon_path]);

  return { ok: true };
});
