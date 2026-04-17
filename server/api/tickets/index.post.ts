import { serverSupabaseClient } from "#supabase/server";
import { admin, bad, body, mustUid, meLite } from "~~/server/lib/app";
import {
  assertTicketAttachmentPaths,
  getTicketMailRecipients,
  getUserAndSupervisorMailRecipients,
  hasTicketMailRecipients,
  mergeTicketMailRecipients,
} from "~~/server/lib/ticket-access";
import { CreateTicketSchema } from "~~/server/utils/schemas";
import { makeTicketTitle } from "~~/server/utils/ai";
import { sendTicketAssignedEmail } from "~~/server/utils/mailer";

export default defineEventHandler(async (event) => {
  const a = admin(event);

  // Paralel init: auth + body parse + supabase client
  const [me, b, supa] = await Promise.all([meLite(event), body(event, CreateTicketSchema), serverSupabaseClient(event)]);
  const uid = await mustUid(event); // meLite sonrası cache hit

  // AI başlık üretimi — body hazır olur olmaz başlar
  const title = await makeTicketTitle(b.description);

  const { data: ticketResult, error: tErr } = await (supa as typeof supa & CreateTicketRpc).rpc("create_ticket", {
    p_assigned_to: b.assignedTo,
    p_title: title,
    p_description: b.description,
    p_priority: b.priority ?? "medium",
  });
  const ticket = Array.isArray(ticketResult) ? ticketResult[0] : ticketResult;
  if (tErr) {
    if (tErr.message === "Unauthorized") throw bad(401, tErr.message);
    if (tErr.message === "Forbidden") throw bad(403, tErr.message);
    throw bad(400, tErr.message);
  }
  if (!ticket?.id) throw bad(400, "Ticket create failed");

  // Mark the creator as having seen their own ticket before responding.
  await a.rpc("mark_ticket_seen", { p_ticket_id: ticket.id, p_user_id: uid });

  if (b.attachments?.length) {
    assertTicketAttachmentPaths(me.org_id, ticket.id, b.attachments);

    const { error: attErr } = await (supa as typeof supa & AddTicketAttachmentsRpc).rpc("add_ticket_attachments", {
      p_ticket_id: ticket.id,
      p_attachments: b.attachments.map((f) => ({ path: f.path, name: f.name, size: f.size, mime: f.mime ?? null })),
    });
    if (attErr) {
      if (attErr.message === "Unauthorized") throw bad(401, attErr.message);
      if (attErr.message === "Forbidden") throw bad(403, attErr.message);
      if (attErr.message.endsWith("not found")) throw bad(404, attErr.message);
      throw bad(400, attErr.message);
    }
  }

  void (async () => {
    try {
      const [assigneeRecipients, creatorSupervisorRecipients] = await Promise.all([
        getTicketMailRecipients(a, me.org_id, b.assignedTo, uid),
        getUserAndSupervisorMailRecipients(a, me.org_id, uid, uid),
      ]);
      const recipients = mergeTicketMailRecipients(assigneeRecipients, creatorSupervisorRecipients);

      if (hasTicketMailRecipients(recipients)) {
        await sendTicketAssignedEmail(event, {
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
        });
      }
    } catch (e) {
      console.error("sendTicketAssignedEmail failed:", e);
    }
  })();

  return { ok: true, id: ticket.id, title: ticket.title, number: ticket.number };
});
