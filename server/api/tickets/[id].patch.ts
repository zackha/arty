import { serverSupabaseClient, serverSupabaseServiceRole } from "#supabase/server";
import { admin, body, mapRpcError, mustUid, meLite } from "~~/server/lib/app";
import { getUserAndSupervisorRecipients, mergeTicketRecipients, notifyMentions, notifyTicket, textPreview, ticketPush } from "~~/server/lib/notify";
import { parseMentionIds, syncDescriptionMentions } from "~~/server/lib/ticket-access";
import { sendTicketAssigneeUpdatedEmail, sendTicketMentionEmail, sendTicketPriorityUpdatedEmail, sendTicketStatusUpdatedEmail } from "~~/server/utils/mailer";
import { UpdateTicketSchema } from "~~/shared/utils/schemas";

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
  const actor = `${me.first_name} ${me.last_name}`;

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

  const description = b.description;
  if (description !== undefined && description !== old.old_description) {
    const supaService = serverSupabaseServiceRole(event);
    const oldMentionIds = new Set(parseMentionIds(old.old_description));
    const newMentionIds = await syncDescriptionMentions(supaService, me.org_id, id, description).catch(() => [] as string[]);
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
          description,
        },
      };
      await notifyMentions(a, me.org_id, trulyNewIds, uid, {
        email: (mail) => sendTicketMentionEmail(event, { ...ticketPayload, ...mail, comment: description }),
        push: ticketPush(ticketPayload.ticket, `${actor} senden bahsetti: ${textPreview(description)}`, uid),
      }).catch(() => {});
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
        getUserAndSupervisorRecipients(a, me.org_id, old.created_by, uid),
        getUserAndSupervisorRecipients(a, me.org_id, old.old_assigned_to, uid),
      ]);

      if (statusChanged || priorityChanged) {
        const recipients = mergeTicketRecipients(creatorRecipients, oldAssigneeRecipients);
        await Promise.all([
          statusChanged
            ? notifyTicket(a, me.org_id, recipients, {
                email: (mail) => sendTicketStatusUpdatedEmail({ ...ticketPayload, ...mail, statusFrom: old.old_status as TicketStatus, statusTo: b.status! }),
                push: ticketPush(ticketPayload.ticket, `Durum ${TICKET_STATUS_LABELS[b.status!]} olarak güncellendi`, uid),
              })
            : Promise.resolve(),
          priorityChanged
            ? notifyTicket(a, me.org_id, recipients, {
                email: (mail) => sendTicketPriorityUpdatedEmail({ ...ticketPayload, ...mail, priorityFrom: old.old_priority as TicketPriority, priorityTo: b.priority! }),
                push: ticketPush(ticketPayload.ticket, `Öncelik ${TICKET_PRIORITY_LABELS[b.priority!]} olarak güncellendi`, uid),
              })
            : Promise.resolve(),
        ]);
      }

      if (assigneeChanged) {
        const newAssigneeId = b.assignedTo ?? old.old_assigned_to;
        const [newAssigneeRecipients, names] = await Promise.all([
          getUserAndSupervisorRecipients(a, me.org_id, newAssigneeId, uid),
          getUserDisplayNames(a, me.org_id, [old.old_assigned_to, newAssigneeId]),
        ]);
        const recipients = mergeTicketRecipients(creatorRecipients, oldAssigneeRecipients, newAssigneeRecipients);
        const assigneeToName = newAssigneeId ? (names.get(newAssigneeId) ?? null) : null;
        await notifyTicket(a, me.org_id, recipients, {
          email: (mail) =>
            sendTicketAssigneeUpdatedEmail({
              ...ticketPayload,
              ...mail,
              assigneeFromName: old.old_assigned_to ? (names.get(old.old_assigned_to) ?? null) : null,
              assigneeToName,
            }),
          push: ticketPush(ticketPayload.ticket, `Sorumlu ${assigneeToName ?? "başka bir kullanıcı"} olarak güncellendi`, uid),
        });
      }
    } catch (e) {
      console.error("sendTicketUpdateEmail failed:", e);
    }
  }

  return { ok: true };
});
