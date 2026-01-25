// server/api/chat/threads/[id]/messages.get.ts
import { serverSupabaseClient } from "#supabase/server";
import { mustUid, bad } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  await mustUid(event);
  const supa = await serverSupabaseClient(event);

  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  const { data, error } = await supa
    .from("chat_messages")
    .select("id, author_id, body, created_at")
    .eq("thread_id", threadId)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  if (error) throw bad(400, error.message);

  return data ?? [];
});
