import { serverSupabaseClient } from "#supabase/server";
import { bad, body, mustUid } from "~~/server/lib/app";
import { z } from "zod";

const UpdateNotificationsSchema = z.object({
  assignedTicketNotifications: z.boolean(),
  supervisedTeamNotifications: z.record(z.string().uuid(), z.boolean()),
});

export default defineEventHandler(async (event) => {
  const id = await mustUid(event);
  const b = await body(event, UpdateNotificationsSchema);
  const supa = await serverSupabaseClient(event);

  const { error } = await supa
    .from("users")
    .update({
      assigned_ticket_notifications: b.assignedTicketNotifications,
      supervised_team_notifications: b.supervisedTeamNotifications,
    })
    .eq("auth_user_id", id);

  if (error) throw bad(400, error.message);
  return { ok: true };
});
