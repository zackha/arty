import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { admin, bad, body, mapRpcError, mustUid, meLite } from "~~/server/lib/app";
import { getUserAndSupervisorRecipients, mergeTicketRecipients, notifyMentions, notifyTicket, textPreview, ticketPush } from "~~/server/lib/notify";
import { assertTicketAttachmentPaths, syncDescriptionMentions } from "~~/server/lib/ticket-access";
import { CreateTicketSchema } from "~~/shared/utils/schemas";
import { makeTicketTitle } from "~~/server/utils/ai";
import { sendTicketAssignedEmail, sendTicketMentionEmail } from "~~/server/utils/mailer";

export default defineEventHandler(async (event) => {
  const a = admin(event);

  const [me, b, supa] = await Promise.all([meLite(event), body(event, CreateTicketSchema), serverSupabaseClient(event)]);
  const uid = await mustUid(event);

  const title = await makeTicketTitle(b.description);

  const { data: ticketResult, error: tErr } = await supa.rpc("create_ticket", {
    p_assigned_to: b.assignedTo,
    p_title: title,
    p_description: b.description,
    p_priority: b.priority ?? "medium",
  });
  const ticket = Array.isArray(ticketResult) ? ticketResult[0] : ticketResult;
  if (tErr) mapRpcError(tErr);
  if (!ticket?.id) throw bad(400, "Ticket create failed");

  if (b.attachments?.length) {
    assertTicketAttachmentPaths(me.org_id, ticket.id, b.attachments);

    const { error: attErr } = await supa.rpc("add_ticket_attachments", {
      p_ticket_id: ticket.id,
      p_attachments: b.attachments.map((f) => ({ path: f.path, name: f.name, size: f.size, mime: f.mime ?? null })),
    });
    if (attErr) mapRpcError(attErr);
  }

  const supaService = serverSupabaseServiceRole(event);
  const mentionIds = await syncDescriptionMentions(supaService, me.org_id, ticket.id, b.description).catch(() => [] as string[]);

  try {
    const [assigneeRecipients, creatorSupervisorRecipients] = await Promise.all([
      getUserAndSupervisorRecipients(a, me.org_id, b.assignedTo, uid),
      getUserAndSupervisorRecipients(a, me.org_id, uid, uid),
    ]);
    const recipients = mergeTicketRecipients(assigneeRecipients, creatorSupervisorRecipients);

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

    const actor = `${me.first_name} ${me.last_name}`;
    await notifyTicket(a, me.org_id, recipients, {
      email: (mail) => sendTicketAssignedEmail(event, { ...ticketPayload, ...mail }),
      push: ticketPush(ticket, `${actor} bir talep oluşturdu`, uid),
    });
    await notifyMentions(a, me.org_id, mentionIds, uid, {
      email: (mail) => sendTicketMentionEmail(event, { ...ticketPayload, ...mail, comment: b.description ?? "" }),
      push: ticketPush(ticket, `${actor} senden bahsetti: ${textPreview(b.description)}`, uid),
    });
  } catch (e) {
    console.error("ticket mail failed:", e);
  }

  return { ok: true, id: ticket.id, title: ticket.title, number: ticket.number };
});
