import { serverSupabaseClient } from "#supabase/server";
import { admin, bad, body, mapRpcError, mustManager } from "~~/server/lib/app";
import { getUserAndSupervisorRecipients, mergeTicketRecipients, notifyTicket, ticketPush } from "~~/server/lib/notify";
import { sendTicketAssigneeUpdatedEmail } from "~~/server/utils/mailer";
import { syncOrgSeats } from "~~/server/utils/paddle";
import { DeactivateOrgUserSchema } from "~~/shared/utils/schemas";

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);
  const id = event.context.params?.id;
  if (!id) throw bad(400, "Missing user id");

  const { reassignTo } = await body(event, DeactivateOrgUserSchema);

  // Confirms the person is in this organization, so it comes before anything the service role does. Safe to repeat if a later step fails.
  const supa = await serverSupabaseClient(event);
  const { data: moved, error } = await supa.rpc("deactivate_org_user", { p_user_id: id, p_reassign_to: reassignTo });
  if (error) mapRpcError(error);

  const a = admin(event);
  const { error: banError } = await a.auth.admin.updateUserById(id, { ban_duration: "876000h" });
  if (banError) throw bad(500, banError.message);

  await syncOrgSeats(a, me.org_id);

  // Their open apps check whether they still belong here (presence.client.ts).
  const channel = a.channel(`workspace:presence:${me.org_id}`);
  await channel.httpSend("removed", { userId: id }).catch(() => {});
  await a.removeChannel(channel);

  if (moved?.length) {
    event.waitUntil(
      (async () => {
        const [fromRecipients, toRecipients, { data: people }] = await Promise.all([
          getUserAndSupervisorRecipients(a, me.org_id, id, me.auth_user_id),
          getUserAndSupervisorRecipients(a, me.org_id, reassignTo, me.auth_user_id),
          a.from("users").select("auth_user_id, first_name, last_name").eq("org_id", me.org_id).in("auth_user_id", [id, reassignTo]),
        ]);
        const nameOf = (userId: string) => {
          const person = people?.find((p) => p.auth_user_id === userId);
          return person ? `${person.first_name} ${person.last_name}`.trim() : null;
        };
        const assigneeFromName = nameOf(id);
        const assigneeToName = nameOf(reassignTo);

        for (const ticket of moved) {
          try {
            const creatorRecipients = await getUserAndSupervisorRecipients(a, me.org_id, ticket.created_by, me.auth_user_id);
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
            await notifyTicket(a, me.org_id, mergeTicketRecipients(creatorRecipients, fromRecipients, toRecipients), {
              email: (mail) => sendTicketAssigneeUpdatedEmail({ ...ticketPayload, ...mail, assigneeFromName, assigneeToName }),
              push: ticketPush(ticketPayload.ticket, `Sorumlu ${assigneeToName ?? "başka bir kullanıcı"} olarak güncellendi`, me.auth_user_id),
            });
          } catch (e) {
            console.error("handover notify failed:", e);
          }
        }
      })().catch((e) => console.error("handover notify failed:", e)),
    );
  }

  return { ok: true };
});
