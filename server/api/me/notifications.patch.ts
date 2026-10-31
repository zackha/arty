import { serverSupabaseClient } from "#supabase/server";
import { bad, body } from "~~/server/lib/app";
import { UpdateNotificationsSchema } from "~~/shared/utils/schemas";

export default defineEventHandler(async (event) => {
  const b = await body(event, UpdateNotificationsSchema);
  const supa = await serverSupabaseClient(event);
  const { error } = await supa.rpc("update_notifications", {
    p_assigned_ticket_notifications: b.assignedTicketNotifications,
    p_supervised_team_notifications: b.supervisedTeamNotifications,
    p_mention_notifications: b.mentionNotifications,
    p_brief_email_notifications: b.briefEmailNotifications,
  });
  if (error) throw bad(400, error.message);
  return { ok: true };
});
