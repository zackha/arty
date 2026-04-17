import { serverSupabaseClient } from "#supabase/server";
import { admin, bad, body, mustUid, meLite, markTicketSeen } from "~~/server/lib/app";
import {
  EMPTY_TICKET_MAIL_RECIPIENTS,
  getTicketMailRecipients,
  getUserAndSupervisorMailRecipients,
  hasTicketMailRecipients,
  mergeTicketMailRecipients,
} from "~~/server/lib/ticket-access";
import { sendTicketAssigneeUpdatedEmail, sendTicketPriorityUpdatedEmail, sendTicketStatusUpdatedEmail } from "~~/server/utils/mailer";
import { UpdateTicketSchema } from "~~/server/utils/schemas";

async function getUserDisplayName(a: ReturnType<typeof admin>, orgId: string, userId: string) {
  const { data } = await a.from("users").select("first_name, last_name").eq("org_id", orgId).eq("auth_user_id", userId).maybeSingle();
  return data ? `${data.first_name} ${data.last_name}`.trim() : null;
}

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const b = await body(event, UpdateTicketSchema);
  const supa = await serverSupabaseClient(event);
  const a = admin(event);

  const id = event.context.params?.id as string;

  const { data, error } = await (supa as typeof supa & UpdateTicketRpc).rpc("update_ticket", {
    p_ticket_id: id,
    p_title: b.title ?? null,
    p_description: b.description ?? null,
    p_priority: b.priority ?? null,
    p_status: b.status ?? null,
    p_assigned_to: b.assignedTo ?? null,
  });

  if (error) {
    const sc = error.message === "Unauthorized" ? 401 : error.message === "Forbidden" ? 403 : error.message.endsWith("not found") ? 404 : 400;
    throw bad(sc, error.message);
  }

  const old = Array.isArray(data) ? data[0] : data;
  if (!old) return { ok: true };

  const priorityChanged = old.event_types.includes("priority_changed");
  const statusChanged = old.event_types.includes("status_changed");
  const assigneeChanged = old.event_types.includes("assignee_changed");

  const ticketPayload = {
    firstName: me.first_name,
    lastName: me.last_name,
    avatarPath: me.avatar_path,
    ticket: {
      id,
      number: old.ticket_number,
      title: b.title ?? old.old_title,
      priority: (b.priority ?? old.old_priority) as TicketPriority,
      status: (b.status ?? old.old_status) as TicketStatus,
      description: b.description ?? old.old_description,
    },
  };

  try {
    if (statusChanged || priorityChanged || assigneeChanged) {
      const creatorRecipients = await getUserAndSupervisorMailRecipients(a, me.org_id, old.created_by, uid);
      const oldAssigneeRecipients = old.old_assigned_to ? await getTicketMailRecipients(a, me.org_id, old.old_assigned_to, uid) : EMPTY_TICKET_MAIL_RECIPIENTS;

      if (statusChanged || priorityChanged) {
        const recipients = mergeTicketMailRecipients(creatorRecipients, oldAssigneeRecipients);
        if (hasTicketMailRecipients(recipients)) {
          if (statusChanged) await sendTicketStatusUpdatedEmail({ ...ticketPayload, ...recipients, statusFrom: old.old_status as TicketStatus, statusTo: b.status! });
          if (priorityChanged) await sendTicketPriorityUpdatedEmail({ ...ticketPayload, ...recipients, priorityFrom: old.old_priority as TicketPriority, priorityTo: b.priority! });
        }
      }

      if (assigneeChanged) {
        const newAssigneeId = b.assignedTo ?? old.old_assigned_to;
        const newAssigneeRecipients = newAssigneeId ? await getTicketMailRecipients(a, me.org_id, newAssigneeId, uid) : EMPTY_TICKET_MAIL_RECIPIENTS;
        const recipients = mergeTicketMailRecipients(creatorRecipients, oldAssigneeRecipients, newAssigneeRecipients);
        if (hasTicketMailRecipients(recipients)) {
          const [assigneeFromName, assigneeToName] = await Promise.all([
            old.old_assigned_to ? getUserDisplayName(a, me.org_id, old.old_assigned_to) : Promise.resolve(null),
            newAssigneeId ? getUserDisplayName(a, me.org_id, newAssigneeId) : Promise.resolve(null),
          ]);
          await sendTicketAssigneeUpdatedEmail({ ...ticketPayload, ...recipients, assigneeFromName, assigneeToName });
        }
      }
    }
  } catch (e) {
    console.error("sendTicketUpdateEmail failed:", e);
  }

  await markTicketSeen(a, me.org_id, id, uid);

  return { ok: true };
});
