import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { admin, bad, body, mustUid, meLite } from "~~/server/lib/app";
import {
  getTicketMailRecipients,
  getUserAndSupervisorMailRecipients,
  hasTicketMailRecipients,
  mergeTicketMailRecipients,
  parseMentionIds,
  sendMentionEmails,
  syncDescriptionMentions,
} from "~~/server/lib/ticket-access";
import { sendTicketAssigneeUpdatedEmail, sendTicketPriorityUpdatedEmail, sendTicketStatusUpdatedEmail } from "~~/server/utils/mailer";
import { UpdateTicketSchema } from "~~/server/utils/schemas";

async function getUserDisplayName(a: ReturnType<typeof admin>, orgId: string, userId: string) {
  const { data } = await a.from("users").select("first_name, last_name").eq("org_id", orgId).eq("auth_user_id", userId).maybeSingle();
  return data ? `${data.first_name} ${data.last_name}`.trim() : null;
}

export default defineEventHandler(async (event) => {
  const id = event.context.params?.id as string;
  const a = admin(event);

  const [me, uid, b, supa] = await Promise.all([meLite(event), mustUid(event), body(event, UpdateTicketSchema), serverSupabaseClient(event)]);

  const { data, error } = await supa.rpc("update_ticket", {
    p_ticket_id: id,
    p_title: b.title ?? undefined,
    p_description: b.description ?? undefined,
    p_priority: b.priority ?? undefined,
    p_status: b.status ?? undefined,
    p_assigned_to: b.assignedTo ?? undefined,
  });

  if (error) {
    if (error.message === "Unauthorized") throw bad(401, error.message);
    if (error.message === "Forbidden") throw bad(403, error.message);
    if (error.message.endsWith("not found")) throw bad(404, error.message);
    throw bad(400, error.message);
  }

  const old = Array.isArray(data) ? data[0] : data;
  if (!old) return { ok: true };

  if (b.description !== undefined && b.description !== old.old_description) {
    const supaService = serverSupabaseServiceRole(event);
    const oldMentionIds = new Set(parseMentionIds(old.old_description));
    const newMentionIds = await syncDescriptionMentions(supaService, me.org_id, id, b.description).catch(() => [] as string[]);
    const trulyNewIds = newMentionIds.filter((mentionUserId) => !oldMentionIds.has(mentionUserId));

    if (trulyNewIds.length) {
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
          description: b.description,
        },
      };
      await sendMentionEmails(event, a, me.org_id, trulyNewIds, uid, { ...ticketPayload, comment: b.description }).catch(() => {});
    }
  }

  const priorityChanged = old.event_types.includes("priority_changed");
  const statusChanged = old.event_types.includes("status_changed");
  const assigneeChanged = old.event_types.includes("assignee_changed");

  if (statusChanged || priorityChanged || assigneeChanged) {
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
      const [creatorRecipients, oldAssigneeRecipients] = await Promise.all([
        getUserAndSupervisorMailRecipients(a, me.org_id, old.created_by, uid),
        getTicketMailRecipients(a, me.org_id, old.old_assigned_to, uid),
      ]);

      if (statusChanged || priorityChanged) {
        const recipients = mergeTicketMailRecipients(creatorRecipients, oldAssigneeRecipients);
        if (hasTicketMailRecipients(recipients)) {
          await Promise.all([
            statusChanged ? sendTicketStatusUpdatedEmail({ ...ticketPayload, ...recipients, statusFrom: old.old_status as TicketStatus, statusTo: b.status! }) : Promise.resolve(),
            priorityChanged
              ? sendTicketPriorityUpdatedEmail({ ...ticketPayload, ...recipients, priorityFrom: old.old_priority as TicketPriority, priorityTo: b.priority! })
              : Promise.resolve(),
          ]);
        }
      }

      if (assigneeChanged) {
        const newAssigneeId = b.assignedTo ?? old.old_assigned_to;
        const [newAssigneeRecipients, assigneeFromName, assigneeToName] = await Promise.all([
          getTicketMailRecipients(a, me.org_id, newAssigneeId, uid),
          getUserDisplayName(a, me.org_id, old.old_assigned_to),
          getUserDisplayName(a, me.org_id, newAssigneeId),
        ]);
        const recipients = mergeTicketMailRecipients(creatorRecipients, oldAssigneeRecipients, newAssigneeRecipients);
        if (hasTicketMailRecipients(recipients)) {
          await sendTicketAssigneeUpdatedEmail({ ...ticketPayload, ...recipients, assigneeFromName, assigneeToName });
        }
      }
    } catch (e) {
      console.error("sendTicketUpdateEmail failed:", e);
    }
  }

  return { ok: true };
});
