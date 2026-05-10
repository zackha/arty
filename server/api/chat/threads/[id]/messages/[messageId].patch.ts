import { serverSupabaseClient } from "#supabase/server";
import { body, bad, mustUid } from "~~/server/lib/app";
import { UpdateChatMessageSchema } from "~~/shared/utils/schemas";

export default defineEventHandler(async (event) => {
  const threadId = event.context.params?.id;
  const messageId = event.context.params?.messageId;
  if (!threadId || !messageId) throw bad(400, "Missing params");

  await mustUid(event);
  const payload = await body(event, UpdateChatMessageSchema);

  const supa = await serverSupabaseClient(event);
  const { data, error } = await supa.rpc("update_chat_message", {
    p_thread_id: threadId,
    p_message_id: messageId,
    p_body: payload.body,
  });
  if (error) throw bad(400, error.message);

  return data![0]!;
});
