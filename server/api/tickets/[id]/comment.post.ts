import { serverSupabaseClient } from "#supabase/server";
import { admin, bad, body, mustUid, meLite, markTicketSeen } from "~~/server/lib/app";
import {
  assertTicketAttachmentPaths,
  EMPTY_TICKET_MAIL_RECIPIENTS,
  getTicketMailRecipients,
  getUserAndSupervisorMailRecipients,
  hasTicketMailRecipients,
  mergeTicketMailRecipients,
} from "~~/server/lib/ticket-access";
import { sendTicketCommentEmail } from "~~/server/utils/mailer";
import { CreateTicketCommentSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const b = await body(event, CreateTicketCommentSchema);
  const a = admin(event);
  const supa = await serverSupabaseClient(event);

  const id = event.context.params?.id as string;

  const { data: ticket, error: tErr } = await a
    .from("tickets")
    .select("id, number, title, description, priority, status, created_by, assigned_to")
    .eq("org_id", me.org_id)
    .eq("id", id)
    .maybeSingle();

  if (tErr) throw bad(400, tErr.message);
  if (!ticket) throw bad(404, "Ticket not found");

  const { data: commentId, error: cErr } = await (supa as typeof supa & CreateTicketCommentRpc).rpc("create_ticket_comment", {
    p_ticket_id: id,
    p_body: b.body,
  });

  if (cErr) {
    const sc = cErr.message === "Unauthorized" ? 401 : cErr.message === "Forbidden" ? 403 : cErr.message.endsWith("not found") ? 404 : 400;
    throw bad(sc, cErr.message);
  }
  if (!commentId) throw bad(400, "Comment create failed");

  if (b.attachments?.length) {
    assertTicketAttachmentPaths(me.org_id, id, b.attachments, commentId);

    const rows = b.attachments.map((f) => ({
      org_id: me.org_id,
      ticket_id: id,
      comment_id: commentId,
      uploader_id: uid,
      path: f.path,
      name: f.name,
      size: f.size,
      mime: f.mime ?? null,
    }));

    const { error: attachmentErr } = await a.from("ticket_comment_attachments").insert(rows);
    if (attachmentErr) throw bad(400, attachmentErr.message);
  }

  try {
    const creatorRecipients = await getUserAndSupervisorMailRecipients(a, me.org_id, ticket.created_by, uid);
    const assigneeRecipients = ticket.assigned_to ? await getTicketMailRecipients(a, me.org_id, ticket.assigned_to, uid) : EMPTY_TICKET_MAIL_RECIPIENTS;
    const recipients = mergeTicketMailRecipients(creatorRecipients, assigneeRecipients);

    if (hasTicketMailRecipients(recipients)) {
      await sendTicketCommentEmail(event, {
        ...recipients,
        firstName: me.first_name,
        lastName: me.last_name,
        avatarPath: me.avatar_path,
        ticket: {
          id: ticket.id,
          number: ticket.number,
          title: ticket.title,
          priority: ticket.priority as TicketPriority,
          status: ticket.status as TicketStatus,
          description: ticket.description,
        },
        comment: b.body,
      });
    }
  } catch (e) {
    console.error("sendTicketCommentEmail failed:", e);
  }

  await markTicketSeen(a, me.org_id, id, uid);

  return { ok: true, commentId };
});
