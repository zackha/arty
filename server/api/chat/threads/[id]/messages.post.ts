import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { body, bad, mustUid } from "~~/server/lib/app";
import { addSignedStorageUrls } from "~~/server/lib/storage";
import { CreateChatMessageSchema } from "~~/shared/utils/schemas";

export default defineEventHandler(async (event) => {
  const threadId = event.context.params?.id;
  if (!threadId) throw bad(400, "Missing thread id");

  await mustUid(event);
  const payload = await body(event, CreateChatMessageSchema);
  const text = payload.body?.trim() || "";
  const attachments = payload.attachments ?? [];
  const messageId = payload.id ?? crypto.randomUUID();
  if (!text && !attachments.length) throw bad(400, "Empty message");

  const supa = await serverSupabaseClient(event);
  const { data, error } = await supa.rpc("send_chat_message", {
    p_thread_id: threadId,
    p_id: messageId,
    p_body: text,
    p_attachments: attachments,
    p_reply_to_id: payload.replyToId,
  });
  if (error) throw bad(400, error.message);

  const msg = data![0]!;
  if (!attachments.length) return { ...msg, attachments: [] };

  const admin = serverSupabaseServiceRole(event);
  const signed = await addSignedStorageUrls(admin.storage, "chat-attachments", attachments);
  return { ...msg, attachments: signed };
});
