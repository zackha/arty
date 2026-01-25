// server/api/chat/threads/[id]/read.post.ts
import { serverSupabaseClient } from "#supabase/server";
import { mustUid, bad } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const uid = await mustUid(event);
  const supa = await serverSupabaseClient(event);

  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const { error } = await supa.from("chat_participants").update({ last_read_at: new Date().toISOString() }).eq("thread_id", threadId).eq("user_id", uid);

  if (error) throw bad(400, error.message);

  return { ok: true };
});
