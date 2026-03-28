import { admin, bad, body, mustUid, meLite } from "~~/server/lib/app";
import { assertTicketAccess } from "~~/server/lib/ticket-access";
import { UpdateTicketCommentSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const b = await body(event, UpdateTicketCommentSchema);
  const a = admin(event);

  const ticketId = event.context.params?.id as string;
  const commentId = event.context.params?.commentId as string;

  const { data: ticket, error: tErr } = await a.from("tickets").select("id, created_by, assigned_to").eq("org_id", me.org_id).eq("id", ticketId).maybeSingle();

  if (tErr) throw bad(400, tErr.message);
  if (!ticket) throw bad(404, "Ticket not found");
  await assertTicketAccess(a, me.org_id, uid, ticket);

  const { data: c, error: cErr } = await a.from("ticket_comments").select("id, body").eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("id", commentId).maybeSingle();

  if (cErr) throw bad(400, cErr.message);
  if (!c) throw bad(404, "Comment not found");

  const from = c.body;
  const to = b.body;

  const updatedAt = new Date().toISOString();

  const { error: upErr } = await a.from("ticket_comments").update({ body: to, updated_at: updatedAt }).eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("id", commentId);

  if (upErr) throw bad(400, upErr.message);

  const { data: ev, error: evErr } = await a
    .from("ticket_events")
    .select("id, payload")
    .eq("org_id", me.org_id)
    .eq("ticket_id", ticketId)
    .eq("type", "comment")
    .eq("payload->>commentId", commentId)
    .maybeSingle();

  if (evErr) throw bad(400, evErr.message);

  if (ev?.id) {
    const basePayload = ev.payload && typeof ev.payload === "object" && !Array.isArray(ev.payload) ? ev.payload : {};
    const newPayload = { ...basePayload, message: to };

    const { error: evUpErr } = await a.from("ticket_events").update({ payload: newPayload }).eq("id", ev.id);

    if (evUpErr) throw bad(400, evUpErr.message);
  }

  const { error: insErr } = await a.from("ticket_events").insert({
    org_id: me.org_id,
    ticket_id: ticketId,
    actor_id: uid,
    type: "comment_updated",
    payload: {
      commentId,
      from,
      updatedAt,
    },
  });

  if (insErr) throw bad(400, insErr.message);

  const { error: touchErr } = await a.from("tickets").update({ updated_at: updatedAt }).eq("org_id", me.org_id).eq("id", ticketId);

  if (touchErr) throw bad(400, touchErr.message);

  return { ok: true };
});
