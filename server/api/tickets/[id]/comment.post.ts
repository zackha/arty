import { admin, bad, body, mustUid, meLite } from "~~/server/lib/app";
import {
  assertTicketAccess,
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

  const id = event.context.params?.id as string;

  const { data: ticket, error: tErr } = await a
    .from("tickets")
    .select("id, number, title, description, priority, status, created_by, assigned_to")
    .eq("org_id", me.org_id)
    .eq("id", id)
    .maybeSingle();

  if (tErr) throw bad(400, tErr.message);
  if (!ticket) throw bad(404, "Ticket not found");

  await assertTicketAccess(a, me.org_id, uid, ticket);

  const { data: c, error: cErr } = await a
    .from("ticket_comments")
    .insert({
      org_id: me.org_id,
      ticket_id: id,
      author_id: uid,
      body: b.body,
    })
    .select("id")
    .single();

  if (cErr) throw bad(400, cErr.message);
  if (!c?.id) throw bad(400, "Comment create failed");

  // ✅ comment attachments (optional)
  if (b.attachments?.length) {
    const rows = b.attachments.map((f) => ({
      org_id: me.org_id,
      ticket_id: id,
      comment_id: c.id,
      uploader_id: uid,
      path: f.path,
      name: f.name,
      size: f.size,
      mime: f.mime ?? null,
    }));

    const { error: caErr } = await a.from("ticket_comment_attachments").insert(rows);
    if (caErr) throw bad(400, caErr.message);
  }

  await a.from("ticket_events").insert({
    org_id: me.org_id,
    ticket_id: id,
    actor_id: uid,
    type: "comment",
    payload: { commentId: c?.id, message: b.body },
  });

  await a.from("tickets").update({ updated_at: new Date().toISOString() }).eq("org_id", me.org_id).eq("id", id);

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

  return { ok: true, commentId: c.id };
});
