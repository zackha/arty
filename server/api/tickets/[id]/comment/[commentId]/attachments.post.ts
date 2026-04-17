import { serverSupabaseClient } from "#supabase/server";
import { admin, bad, body, meLite } from "~~/server/lib/app";
import { addSignedTicketAttachmentUrls, assertTicketAttachmentPaths } from "~~/server/lib/ticket-access";
import { AttachmentListSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const ticketId = String(event.context.params?.id || "");
  const commentId = String(event.context.params?.commentId || "");
  const a = admin(event);

  const [me, b, supa] = await Promise.all([meLite(event), body(event, AttachmentListSchema), serverSupabaseClient(event)]);
  assertTicketAttachmentPaths(me.org_id, ticketId, b.attachments, commentId);

  const { data: inserted, error } = await (supa as typeof supa & AddTicketCommentAttachmentsRpc).rpc("add_ticket_comment_attachments", {
    p_ticket_id: ticketId,
    p_comment_id: commentId,
    p_attachments: b.attachments.map((f) => ({ path: f.path, name: f.name, size: f.size, mime: f.mime ?? null })),
  });

  if (error) {
    if (error.message === "Unauthorized") throw bad(401, error.message);
    if (error.message === "Forbidden") throw bad(403, error.message);
    if (error.message?.endsWith("not found")) throw bad(404, error.message);
    throw bad(400, error.message);
  }

  return { ok: true, attachments: await addSignedTicketAttachmentUrls(a, inserted ?? []) };
});
