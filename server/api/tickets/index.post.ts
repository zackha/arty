import { admin, bad, body, mustUid, meLite } from "~~/server/lib/app";
import { getTicketMailRecipients, getUserAndSupervisorMailRecipients, hasTicketMailRecipients, mergeTicketMailRecipients } from "~~/server/lib/ticket-access";
import { CreateTicketSchema } from "~~/server/utils/schemas";
import { makeTicketTitle } from "~~/server/utils/ai";
import { sendTicketAssignedEmail } from "~~/server/utils/mailer";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const b = await body(event, CreateTicketSchema);
  const a = admin(event);

  const { data: assignee, error: assErr } = await a
    .from("users")
    .select("auth_user_id, email, first_name, avatar_path")
    .eq("org_id", me.org_id)
    .eq("auth_user_id", b.assignedTo)
    .maybeSingle();

  if (assErr) throw bad(400, assErr.message);
  if (!assignee) throw bad(400, "Assigned user not in your organization");

  const title = await makeTicketTitle(b.description);
  const now = new Date().toISOString();

  const { data: last, error: nErr } = await a.from("tickets").select("number").eq("org_id", me.org_id).order("number", { ascending: false }).limit(1).maybeSingle();

  if (nErr) throw bad(400, nErr.message);

  const number = (last?.number ?? 0) + 1;

  const { data: ticket, error: tErr } = await a
    .from("tickets")
    .insert({
      org_id: me.org_id,
      number,
      created_by: uid,
      assigned_to: b.assignedTo,
      title,
      description: b.description,
      priority: b.priority ?? "medium",
      status: "open",
      created_at: now,
      updated_at: now,
    })
    .select("id, number, title, priority, status, assigned_to, description")
    .single();

  if (tErr) throw bad(400, tErr.message);
  if (!ticket?.id) throw bad(400, "Ticket create failed");

  if (b.attachments?.length) {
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

  try {
    const assigneeRecipients = await getTicketMailRecipients(a, me.org_id, b.assignedTo, uid);
    const creatorSupervisorRecipients = await getUserAndSupervisorMailRecipients(a, me.org_id, uid, uid);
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

  return { ok: true, id: ticket.id, title: ticket.title, number: ticket.number };
});
