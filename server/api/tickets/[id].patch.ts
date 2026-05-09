import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { admin, body, mapRpcError, mustUid, meLite } from "~~/server/lib/app";
import {
  getUserAndSupervisorMailRecipients,
  hasTicketMailRecipients,
  mergeTicketMailRecipients,
  parseMentionIds,
  sendMentionEmails,
  syncDescriptionMentions,
} from "~~/server/lib/ticket-access";
import { sendTicketAssigneeUpdatedEmail, sendTicketPriorityUpdatedEmail, sendTicketStatusUpdatedEmail } from "~~/server/utils/mailer";
import { UpdateTicketSchema } from "~~/server/utils/schemas";

async function getUserDisplayNames(a: ReturnType<typeof admin>, orgId: string, userIds: string[]): Promise<Map<string, string>> {
  const ids = [...new Set(userIds.filter(Boolean))];
  if (!ids.length) return new Map();
  const { data } = await a.from("users").select("auth_user_id, first_name, last_name").eq("org_id", orgId).in("auth_user_id", ids);
  const map = new Map<string, string>();
  for (const row of data ?? []) map.set(row.auth_user_id, `${row.first_name} ${row.last_name}`.trim());
  return map;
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

  if (error) mapRpcError(error);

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
        getUserAndSupervisorMailRecipients(a, me.org_id, old.old_assigned_to, uid),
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
        const [newAssigneeRecipients, names] = await Promise.all([
          getUserAndSupervisorMailRecipients(a, me.org_id, newAssigneeId, uid),
          getUserDisplayNames(a, me.org_id, [old.old_assigned_to, newAssigneeId]),
        ]);
        const recipients = mergeTicketMailRecipients(creatorRecipients, oldAssigneeRecipients, newAssigneeRecipients);
        if (hasTicketMailRecipients(recipients)) {
          await sendTicketAssigneeUpdatedEmail({
            ...ticketPayload,
            ...recipients,
            assigneeFromName: old.old_assigned_to ? (names.get(old.old_assigned_to) ?? null) : null,
            assigneeToName: newAssigneeId ? (names.get(newAssigneeId) ?? null) : null,
          });
        }
      }
    } catch (e) {
      console.error("sendTicketUpdateEmail failed:", e);
    }
  }

  return { ok: true };
});
