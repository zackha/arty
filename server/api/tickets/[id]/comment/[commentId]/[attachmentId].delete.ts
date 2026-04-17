import { serverSupabaseClient } from "#supabase/server";
import { admin, bad, mustUid } from "~~/server/lib/app";
import { removeStoragePaths } from "~~/server/lib/storage";

export default defineEventHandler(async (event) => {
  const a = admin(event);
  const [supa] = await Promise.all([serverSupabaseClient(event), mustUid(event)]);

  const ticketId = String(event.context.params?.id || "");
  const commentId = String(event.context.params?.commentId || "");
  const attachmentId = String(event.context.params?.attachmentId || "");

  const { data, error } = await (supa as typeof supa & DeleteTicketCommentAttachmentRpc).rpc("delete_ticket_comment_attachment", {
    p_ticket_id: ticketId,
    p_comment_id: commentId,
    p_attachment_id: attachmentId,
  });

  if (error) {
    if (error.message === "Unauthorized") throw bad(401, error.message);
    if (error.message === "Forbidden") throw bad(403, error.message);
    if (error.message?.endsWith("not found")) throw bad(404, error.message);
    throw bad(400, error.message);
  }

  const paths = (data ?? []).map((r) => r.storage_path).filter(Boolean);
  if (paths.length) await removeStoragePaths(a.storage, "ticket-attachments", paths);

  return { ok: true };
});
