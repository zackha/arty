import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { admin, bad, body, mapRpcError, mustUid, meLite } from "~~/server/lib/app";
import { getTicketRecipients, notifyMentions, notifyTicket, ticketPush, withoutUsers } from "~~/server/lib/notify";
import { assertTicketAttachmentPaths, insertCommentMentions } from "~~/server/lib/ticket-access";
import { sendTicketCommentEmail, sendTicketMentionEmail } from "~~/server/utils/mailer";
import { CreateTicketCommentSchema } from "~~/shared/utils/schemas";

export default defineEventHandler(async (event) => {
  const id = event.context.params?.id as string;
  const a = admin(event);

  const [me, uid, b, supa] = await Promise.all([meLite(event), mustUid(event), body(event, CreateTicketCommentSchema), serverSupabaseClient(event)]);

  // The step the comment is sent with ("Yorumla ve kapat"): the status chip's change, recorded just before the comment, so
  // no realtime update of the ticket carries the old status after it and the timeline shows the change above the comment,
  // as the email does. If it fails the comment still goes, and the answer says so.
  const save = async () => {
    const statusResult = b.status ? await supa.rpc("update_ticket", { p_ticket_id: id, p_status: b.status }) : null;
    const commentResult = await supa.rpc("create_ticket_comment", { p_ticket_id: id, p_body: b.body });
    return { statusResult, commentResult };
  };
  const [ticketResult, { statusResult, commentResult }] = await Promise.all([
    a.from("tickets").select("id, number, title, description, created_by, assigned_to").eq("org_id", me.org_id).eq("id", id).maybeSingle(),
    save(),
  ]);

  const statusFailed = Boolean(statusResult?.error);
  if (statusResult?.error) console.error("comment status failed:", statusResult.error.message);
  const old = statusResult?.data?.[0];
  const status = b.status && old?.event_types.includes("status_changed") ? { from: old.old_status as TicketStatus, to: b.status } : undefined;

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
      const recipients = await getTicketRecipients(a, me.org_id, ticket, uid);
      const ticketPayload = {
        firstName: me.first_name,
        lastName: me.last_name,
        avatarPath: me.avatar_path,
        ticket: {
          id: ticket.id,
          number: ticket.number,
          title: ticket.title,
          description: ticket.description,
        },
      };

      const actor = personName(me);
      const said = textPreview(b.body);
      const did = status ? ` durumu ${TICKET_STATUS_LABELS[status.to]} olarak güncelledi` : "";
      const mentioned = await notifyMentions(a, me.org_id, mentionIds, uid, {
        email: (mail) => sendTicketMentionEmail({ ...ticketPayload, ...mail, comment: b.body, status }),
        push: ticketPush(ticket, `${actor} senden bahsetti: ${said}`, uid),
      });
      await notifyTicket(a, me.org_id, withoutUsers(recipients, mentioned), {
        email: (mail) => sendTicketCommentEmail({ ...ticketPayload, ...mail, comment: b.body, status }),
        push: ticketPush(ticket, said ? `${actor}${did}: ${said}` : `${actor}${did || " yorum yaptı"}`, uid),
      });
    } catch (e) {
      console.error("ticket comment mail failed:", e);
    }
  }

  return { ok: true, commentId, statusFailed };
});
