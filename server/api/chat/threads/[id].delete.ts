import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";
import { removeStoragePaths } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  await mustUid(event);
  const supa = await serverSupabaseClient(event);
  const { data, error } = await (supa as typeof supa & ChatThreadsRpc).rpc("delete_chat_thread", { p_thread_id: threadId });
  if (error) throw bad(400, error.message);

  const result = data![0]!;
  const admin = serverSupabaseServiceRole(event);
  await Promise.all([
    result.icon_path ? removeStoragePaths(admin.storage, "chat-thread-icons", [result.icon_path]) : Promise.resolve(),
    result.attachment_paths?.length ? removeStoragePaths(admin.storage, "chat-attachments", result.attachment_paths) : Promise.resolve(),
  ]);

  return { ok: true };
});
