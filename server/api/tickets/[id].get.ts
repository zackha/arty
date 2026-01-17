import { admin, bad, mustUid, meLite } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const a = admin(event);

  const id = event.context.params?.id as string;

  const { data: ticket, error: tErr } = await a
    .from("tickets")
    .select("id, title, description, attachment_path, priority, status, created_at, updated_at, created_by, assigned_to")
    .eq("org_id", me.org_id)
    .eq("id", id)
    .maybeSingle();

  if (tErr) throw bad(400, tErr.message);
  if (!ticket) throw bad(404, "Ticket not found");

  const isMember = ticket.created_by === uid || ticket.assigned_to === uid;
  if (!isMember) throw bad(403, "Forbidden");

  const { data: events, error: eErr } = await a
    .from("ticket_events")
    .select("id, type, actor_id, payload, created_at")
    .eq("ticket_id", id)
    .order("created_at", { ascending: true });

  if (eErr) throw bad(400, eErr.message);

  return {
    ticket: {
      ...ticket,
      timeline: (events ?? []).map((x) => ({
        id: x.id,
        type: x.type,
        actor_id: x.actor_id,
        created_at: x.created_at,
        data: x.payload ?? {},
      })),
    },
  };
});
