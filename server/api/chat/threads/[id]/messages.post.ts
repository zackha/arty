// server/api/chat/threads/[id]/messages.post.ts
import { bad } from "~~/server/lib/app";
import { requireChatThread } from "~~/server/lib/chat";

export default defineEventHandler(async (event) => {
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const { uid, admin, thread } = await requireChatThread(event, threadId);

  const { body } = await readBody<{ body: string }>(event);
  const text = body?.trim();
  if (!text) throw bad(400, "Empty message");
  const { data: inserted, error: insErr } = await admin
    .from("chat_messages")
    .insert({
      org_id: thread.org_id,
      thread_id: threadId,
      author_id: uid,
      body: text,
    })
    .select("id, author_id, body, created_at")
    .single();

  if (insErr) throw bad(400, insErr.message);

  await admin.from("chat_threads").update({ last_message_at: inserted.created_at }).eq("id", threadId);

  return inserted;
});
