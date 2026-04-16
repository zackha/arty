import { bad, mustUid } from "~~/server/lib/app";
import { serverSupabaseClient } from "#supabase/server";

export default defineEventHandler(async (event) => {
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  await mustUid(event);
  const supa = await serverSupabaseClient(event);
  const { error } = await (supa as any).rpc("mark_chat_thread_read", { p_thread_id: threadId });
  if (error) throw bad(400, error.message);

  return { ok: true };
});
