import { bad } from "~~/server/lib/app";
import { requireChatThread } from "~~/server/lib/chat";

export default defineEventHandler(async (event) => {
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const { uid, admin, thread } = await requireChatThread(event, threadId);
  const { error } = await admin
    .from("chat_participants")
    .update({ last_read_at: new Date().toISOString() })
    .eq("org_id", thread.org_id)
    .eq("thread_id", threadId)
    .eq("user_id", uid);
  if (error) throw bad(400, error.message);

  return { ok: true };
});
