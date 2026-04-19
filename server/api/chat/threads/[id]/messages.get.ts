import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";
import { addSignedStorageUrls } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  await mustUid(event);
  const supa = await serverSupabaseClient(event);
  const { data, error } = await supa.rpc("list_chat_messages", { p_thread_id: threadId });
  if (error) throw bad(400, error.message);

  const messages = (data ?? []) as ChatMessage[];
  const admin = serverSupabaseServiceRole(event);

  return await Promise.all(
    messages.map(async (msg) => ({
      ...msg,
      attachments: await addSignedStorageUrls(admin.storage, "chat-attachments", msg.attachments ?? []),
    })),
  );
});
