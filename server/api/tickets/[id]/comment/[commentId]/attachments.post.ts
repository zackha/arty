import { admin, bad, body, mustUid, meLite } from "~~/server/lib/app";
import { addSignedTicketAttachmentUrls, assertTicketAccess } from "~~/server/lib/ticket-access";
import { z } from "zod";

const Schema = z.object({
  attachments: z
    .array(
      z.object({
        path: z.string().min(1),
        name: z.string().min(1),
        size: z.number().int().positive().max(1048576),
        mime: z.string().optional(),
      }),
    )
    .min(1),
});

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const a = admin(event);

  const ticketId = String(event.context.params?.id || "");
  const commentId = String(event.context.params?.commentId || "");

  const { data: ticket, error: ticketErr } = await a.from("tickets").select("created_by, assigned_to").eq("org_id", me.org_id).eq("id", ticketId).maybeSingle();
  if (ticketErr) throw bad(400, ticketErr.message);
  if (!ticket) throw bad(404, "Ticket not found");
  await assertTicketAccess(a, me.org_id, uid, ticket);

  const { data: c, error: cErr } = await a.from("ticket_comments").select("id").eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("id", commentId).maybeSingle();

  if (cErr) throw bad(400, cErr.message);
  if (!c) throw bad(404, "Comment not found");

  const b = await body(event, Schema);

  const rows = b.attachments.map((f) => ({
    org_id: me.org_id,
    ticket_id: ticketId,
    comment_id: commentId,
    uploader_id: uid,
    path: f.path,
    name: f.name,
    size: f.size,
    mime: f.mime ?? null,
  }));

  const { data: inserted, error } = await a.from("ticket_comment_attachments").insert(rows).select("id,path,name,size,mime");
  if (error) throw bad(400, error.message);

  return { ok: true, attachments: await addSignedTicketAttachmentUrls(a, inserted ?? []) };
});
