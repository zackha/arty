import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { admin, bad, body, mustUid, meLite } from "~~/server/lib/app";
import {
  assertTicketAttachmentPaths,
  EMPTY_TICKET_MAIL_RECIPIENTS,
  getTicketMailRecipients,
  getUserAndSupervisorMailRecipients,
  hasTicketMailRecipients,
  insertCommentMentions,
  mergeTicketMailRecipients,
  sendMentionEmails,
} from "~~/server/lib/ticket-access";
import { sendTicketCommentEmail, sendTicketStatusUpdatedEmail } from "~~/server/utils/mailer";
import { inferTicketStatus } from "~~/server/utils/ai";
import { CreateTicketCommentSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const id = event.context.params?.id as string;
  const a = admin(event);

  const [me, uid, b, supa] = await Promise.all([meLite(event), mustUid(event), body(event, CreateTicketCommentSchema), serverSupabaseClient(event)]);

  const [ticketResult, commentResult] = await Promise.all([
    a.from("tickets").select("id, number, title, description, priority, status, created_by, assigned_to").eq("org_id", me.org_id).eq("id", id).maybeSingle(),
    supa.rpc("create_ticket_comment", {
      p_ticket_id: id,
      p_body: b.body,
    }),
  ]);

  if (commentResult.error) {
    if (commentResult.error.message === "Unauthorized") throw bad(401, commentResult.error.message);
    if (commentResult.error.message === "Forbidden") throw bad(403, commentResult.error.message);
    if (commentResult.error.message.endsWith("not found")) throw bad(404, commentResult.error.message);
    throw bad(400, commentResult.error.message);
  }
  if (!commentResult.data) throw bad(400, "Comment create failed");

  const commentId = commentResult.data;
  const supaService = serverSupabaseServiceRole(event);
  const mentionIds = await insertCommentMentions(supaService, me.org_id, id, commentId, b.body).catch(() => [] as string[]);

  if (b.attachments?.length) {
    assertTicketAttachmentPaths(me.org_id, id, b.attachments, commentId);

    const { error: attachmentErr } = await supa.rpc("add_ticket_comment_attachments", {
      p_ticket_id: id,
      p_comment_id: commentId,
      p_attachments: b.attachments.map((f) => ({ path: f.path, name: f.name, size: f.size, mime: f.mime ?? null })),
    });
    if (attachmentErr) {
      if (attachmentErr.message === "Unauthorized") throw bad(401, attachmentErr.message);
      if (attachmentErr.message === "Forbidden") throw bad(403, attachmentErr.message);
      if (attachmentErr.message.endsWith("not found")) throw bad(404, attachmentErr.message);
      throw bad(400, attachmentErr.message);
    }
  }

  const ticket = ticketResult.data;
  let aiStatus: TicketStatus | null = null;

  if (ticket?.status) {
    const suggestedStatus = await inferTicketStatus(b.body, ticket.status);
    if (suggestedStatus) {
      const { error: statusErr } = await a.rpc("update_ticket_status_by_ai", {
        p_org_id: me.org_id,
        p_ticket_id: id,
        p_actor_id: uid,
        p_status: suggestedStatus,
      });
      if (!statusErr) aiStatus = suggestedStatus;
    }
  }

  if (ticket) {
    try {
      const [creatorRecipients, assigneeRecipients] = await Promise.all([
        getUserAndSupervisorMailRecipients(a, me.org_id, ticket.created_by, uid),
        ticket.assigned_to ? getTicketMailRecipients(a, me.org_id, ticket.assigned_to, uid) : Promise.resolve(EMPTY_TICKET_MAIL_RECIPIENTS),
      ]);
      const recipients = mergeTicketMailRecipients(creatorRecipients, assigneeRecipients);
      const notifiedEmails = new Set([...recipients.to, ...recipients.cc, ...recipients.bcc]);
      const ticketPayload = {
        firstName: me.first_name,
        lastName: me.last_name,
        avatarPath: me.avatar_path,
        ticket: {
          id: ticket.id,
          number: ticket.number,
          title: ticket.title,
          priority: ticket.priority as TicketPriority,
          status: (aiStatus ?? ticket.status) as TicketStatus,
          description: ticket.description,
        },
      };

      if (hasTicketMailRecipients(recipients)) {
        await sendTicketCommentEmail(event, { ...ticketPayload, ...recipients, comment: b.body });
        if (aiStatus) {
          await sendTicketStatusUpdatedEmail({ ...ticketPayload, ...recipients, statusFrom: ticket.status as TicketStatus, statusTo: aiStatus });
        }
      }

      await sendMentionEmails(event, a, me.org_id, mentionIds, uid, notifiedEmails, { ...ticketPayload, comment: b.body });
    } catch (e) {
      console.error("ticket comment mail failed:", e);
    }
  }

  return { ok: true, commentId, aiStatus };
});
