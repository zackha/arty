import { admin, bad, body, mustUid, meLite } from "~~/server/lib/app";
import { UpdateTicketCommentSchema } from "~~/server/utils/schemas";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const b = await body(event, UpdateTicketCommentSchema);
  const a = admin(event);

  const ticketId = event.context.params?.id as string;
  const commentId = event.context.params?.commentId as string;

  // 1) Ticket var mı + org aynı mı?
  const { data: ticket, error: tErr } = await a.from("tickets").select("id, created_by, assigned_to").eq("org_id", me.org_id).eq("id", ticketId).maybeSingle();

  if (tErr) throw bad(400, tErr.message);
  if (!ticket) throw bad(404, "Ticket not found");

  // 2) Üye mi? (created_by veya assigned_to)
  // const isMember = ticket.created_by === uid || ticket.assigned_to === uid;
  // if (!isMember) throw bad(403, "Forbidden");

  // 3) Comment var mı + bu ticket'a mı ait?
  const { data: c, error: cErr } = await a.from("ticket_comments").select("id, body").eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("id", commentId).maybeSingle();

  if (cErr) throw bad(400, cErr.message);
  if (!c) throw bad(404, "Comment not found");

  const from = c.body;
  const to = b.body;

  const updatedAt = new Date().toISOString();

  // 4) Comment güncelle (body + updated_at)
  const { error: upErr } = await a.from("ticket_comments").update({ body: to, updated_at: updatedAt }).eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("id", commentId);

  if (upErr) throw bad(400, upErr.message);

  // 5) Orijinal comment event'inin payload.message alanını da güncelle (UI aynı yerden okuyor)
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

  // 6) comment_updated event'i yaz
  const { error: insErr } = await a.from("ticket_events").insert({
    org_id: me.org_id,
    ticket_id: ticketId,
    actor_id: uid,
    type: "comment_updated",
    payload: {
      commentId,
      from,
      to,
      updatedAt,
    },
  });

  if (insErr) throw bad(400, insErr.message);

  // 7) Ticket updated_at dokun
  const { error: touchErr } = await a.from("tickets").update({ updated_at: updatedAt }).eq("org_id", me.org_id).eq("id", ticketId);

  if (touchErr) throw bad(400, touchErr.message);

  return { ok: true };
});
