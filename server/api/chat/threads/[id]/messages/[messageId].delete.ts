import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";
import { removeStoragePaths } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  const threadId = event.context.params?.id;
  const messageId = event.context.params?.messageId;
  if (!threadId || !messageId) throw bad(400, "Missing params");

  await mustUid(event);
  const supa = await serverSupabaseClient(event);
  const { data, error } = await (supa as typeof supa & ChatThreadsRpc).rpc("delete_chat_message", {
    p_thread_id: threadId,
    p_message_id: messageId,
  });
  if (error) throw bad(400, error.message);

  const result = data![0]!;
  if (result.attachment_paths?.length) {
    const admin = serverSupabaseServiceRole(event);
    await removeStoragePaths(admin.storage, "chat-attachments", result.attachment_paths);
  }

  return { ok: true };
});
