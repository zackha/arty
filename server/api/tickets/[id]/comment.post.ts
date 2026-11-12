import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { admin, bad, body, mapRpcError, mustUid, meLite } from "~~/server/lib/app";
import { getTicketRecipients, notifyMentions, notifyTicket, ticketPush, withoutUsers } from "~~/server/lib/notify";
import { assertTicketAttachmentPaths, insertCommentMentions } from "~~/server/lib/ticket-access";
import { sendTicketCommentEmail, sendTicketMentionEmail, sendTicketStatusUpdatedEmail } from "~~/server/utils/mailer";
import { inferTicketStatus } from "~~/server/utils/ai";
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
    a.from("tickets").select("id, number, title, description, priority, status, created_by, assigned_to").eq("org_id", me.org_id).eq("id", id).maybeSingle(),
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

  // AI status inference: yavaş (1-3s OpenAI çağrısı). Background'a alındı; client realtime ile
  // status_changed event'ini alacak. event.waitUntil Cloudflare Worker'da response sonrası iş için.
  // A comment sent with a status has had its status picked by the person; Arty doesn't guess over it.
  if (ticket?.status && !b.status) {
    event.waitUntil(
      (async () => {
        try {
          const suggestedStatus = await inferTicketStatus(b.body, ticket.status);
          if (!suggestedStatus) return;
          // Tahmin sürerken kullanıcı durumu elle değiştirdiyse onun seçimine dokunma.
          const { data: current } = await a.from("tickets").select("status").eq("org_id", me.org_id).eq("id", id).maybeSingle();
          if (current?.status !== ticket.status) return;
          const { error: statusErr } = await a.rpc("update_ticket_status_by_ai", {
            p_org_id: me.org_id,
            p_ticket_id: id,
            p_actor_id: uid,
            p_status: suggestedStatus,
          });
          if (statusErr) return;

          await notifyTicket(a, me.org_id, await getTicketRecipients(a, me.org_id, ticket, uid), {
            email: (mail) =>
              // Arty changed it, not the person who commented
              sendTicketStatusUpdatedEmail({
                firstName: "Arty",
                lastName: "",
                avatarPath: null,
                ticket: {
                  id: ticket.id,
                  number: ticket.number,
                  title: ticket.title,
                  description: ticket.description,
                },
                ...mail,
                statusFrom: ticket.status as TicketStatus,
                statusTo: suggestedStatus,
              }),
            push: ticketPush(ticket, `Durum ${TICKET_STATUS_LABELS[suggestedStatus as TicketStatus]} olarak güncellendi`),
          });
        } catch (e) {
          console.error("AI status inference failed:", e);
        }
      })(),
    );
  }

  return { ok: true, commentId, statusFailed };
});
