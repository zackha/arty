import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { admin, bad, body, mapRpcError, mustUid, meLite } from "~~/server/lib/app";
import {
  assertTicketAttachmentPaths,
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

  if (commentResult.error) mapRpcError(commentResult.error);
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
    if (attachmentErr) mapRpcError(attachmentErr);
  }

  const ticket = ticketResult.data;

  // Comment email + mention emails: hızlı, response'tan önce
  if (ticket) {
    try {
      const [creatorRecipients, assigneeRecipients] = await Promise.all([
        getUserAndSupervisorMailRecipients(a, me.org_id, ticket.created_by, uid),
        ticket.assigned_to ? getUserAndSupervisorMailRecipients(a, me.org_id, ticket.assigned_to, uid) : Promise.resolve({ to: [], cc: [], bcc: [] } as TicketMailRecipients),
      ]);
      const recipients = mergeTicketMailRecipients(creatorRecipients, assigneeRecipients);
      const ticketPayload = {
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
      };

      if (hasTicketMailRecipients(recipients)) {
        await sendTicketCommentEmail(event, { ...ticketPayload, ...recipients, comment: b.body });
      }
      await sendMentionEmails(event, a, me.org_id, mentionIds, uid, { ...ticketPayload, comment: b.body });
    } catch (e) {
      console.error("ticket comment mail failed:", e);
    }
  }

  // AI status inference: yavaş (1-3s OpenAI çağrısı). Background'a alındı; client realtime ile
  // status_changed event'ini alacak. event.waitUntil Cloudflare Worker'da response sonrası iş için.
  if (ticket?.status) {
    event.waitUntil(
      (async () => {
        try {
          const suggestedStatus = await inferTicketStatus(b.body, ticket.status);
          if (!suggestedStatus) return;
          const { error: statusErr } = await a.rpc("update_ticket_status_by_ai", {
            p_org_id: me.org_id,
            p_ticket_id: id,
            p_actor_id: uid,
            p_status: suggestedStatus,
          });
          if (statusErr) return;

          const [creatorRecipients, assigneeRecipients] = await Promise.all([
            getUserAndSupervisorMailRecipients(a, me.org_id, ticket.created_by, uid),
            ticket.assigned_to ? getUserAndSupervisorMailRecipients(a, me.org_id, ticket.assigned_to, uid) : Promise.resolve({ to: [], cc: [], bcc: [] } as TicketMailRecipients),
          ]);
          const recipients = mergeTicketMailRecipients(creatorRecipients, assigneeRecipients);
          if (!hasTicketMailRecipients(recipients)) return;

          await sendTicketStatusUpdatedEmail({
            firstName: me.first_name,
            lastName: me.last_name,
            avatarPath: me.avatar_path,
            ticket: {
              id: ticket.id,
              number: ticket.number,
              title: ticket.title,
              priority: ticket.priority as TicketPriority,
              status: suggestedStatus as TicketStatus,
              description: ticket.description,
            },
            ...recipients,
            statusFrom: ticket.status as TicketStatus,
            statusTo: suggestedStatus,
          });
        } catch (e) {
          console.error("AI status inference failed:", e);
        }
      })(),
    );
  }

  return { ok: true, commentId };
});
