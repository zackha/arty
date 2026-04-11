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
  const me = await meLite(event);
  const uid = await mustUid(event);
  const b = await body(event, CreateTicketSchema);
  const a = admin(event);
  const supa = await serverSupabaseClient(event);
  const titlePromise = makeTicketTitle(b.description);

  const { data: assignee, error: assErr } = await a.from("users").select("auth_user_id").eq("org_id", me.org_id).eq("auth_user_id", b.assignedTo).maybeSingle();

  if (assErr) throw bad(400, assErr.message);
  if (!assignee) throw bad(400, "Assigned user not in your organization");

  const title = await titlePromise;
  const now = new Date().toISOString();

  const { data: ticketResult, error: tErr } = await (supa as typeof supa & CreateTicketRpc).rpc("create_ticket_with_number", {
    p_org_id: me.org_id,
    p_created_by: uid,
    p_assigned_to: b.assignedTo,
    p_title: title,
    p_description: b.description,
    p_priority: b.priority ?? "medium",
    p_status: "open",
    p_created_at: now,
    p_updated_at: now,
  });
  const ticket = Array.isArray(ticketResult) ? ticketResult[0] : ticketResult;
  if (tErr) throw bad(400, tErr.message);
  if (!ticket?.id) throw bad(400, "Ticket create failed");

  if (b.attachments?.length) {
    assertTicketAttachmentPaths(me.org_id, b.attachments);

    const rows = b.attachments.map((f) => ({
      org_id: me.org_id,
      ticket_id: ticket.id,
      uploader_id: uid,
      path: f.path,
      name: f.name,
      size: f.size,
      mime: f.mime ?? null,
    }));

    const { error: attErr } = await a.from("ticket_attachments").insert(rows);
    if (attErr) throw bad(400, attErr.message);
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
