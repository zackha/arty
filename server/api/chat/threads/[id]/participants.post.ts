import { serverSupabaseClient } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  await mustUid(event);
  const { userId } = await readBody<{ userId?: string }>(event);
  if (!userId) throw bad(400, "Missing userId");

  const supa = await serverSupabaseClient(event);
  const { error } = await (supa as typeof supa & ChatThreadsRpc).rpc("add_chat_participant", {
    p_thread_id: threadId,
    p_user_id: userId,
  });
  if (error) throw bad(400, error.message);

  return { ok: true };
});
