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

  // The whole thread's files are signed in one request, then handed back to their messages in order.
  const messages = (data ?? []) as ChatMessage[];
  const signed = await addSignedStorageUrls(
    serverSupabaseServiceRole(event).storage,
    "chat-attachments",
    messages.flatMap((msg) => msg.attachments),
  );
  let cursor = 0;
  return messages.map((msg) => ({ ...msg, attachments: signed.slice(cursor, (cursor += msg.attachments.length)) }));
});
