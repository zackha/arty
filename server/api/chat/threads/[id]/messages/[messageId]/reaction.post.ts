import { serverSupabaseClient } from "#supabase/server";
import { body, bad, mustUid } from "~~/server/lib/app";
import { SetChatReactionSchema } from "~~/shared/utils/schemas";

export default defineEventHandler(async (event) => {
  const threadId = event.context.params?.id;
  const messageId = event.context.params?.messageId;
  if (!threadId || !messageId) throw bad(400, "Missing params");

  await mustUid(event);
  const payload = await body(event, SetChatReactionSchema);

  const supa = await serverSupabaseClient(event);
  const { error } = await supa.rpc("set_chat_reaction", {
    p_thread_id: threadId,
    p_message_id: messageId,
    p_reaction: payload.reaction ?? undefined,
  });
  if (error) throw bad(400, error.message);

  return { ok: true };
});
