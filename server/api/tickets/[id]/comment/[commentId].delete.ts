import { admin, bad, meLite, nowIso, param } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const a = admin(event);

  const ticketId = param(event, "id");
  const commentId = param(event, "commentId");

  const { data: ticket, error: tErr } = await a.from("tickets").select("id, created_by, assigned_to").eq("org_id", me.org_id).eq("id", ticketId).maybeSingle();

  if (tErr) throw bad(400, tErr.message);
  if (!ticket) throw bad(404, "Ticket not found");

  const { data: c, error: cErr } = await a.from("ticket_comments").select("id").eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("id", commentId).maybeSingle();

  if (cErr) throw bad(400, cErr.message);
  if (!c) throw bad(404, "Comment not found");

  const { error: delErr } = await a.from("ticket_comments").delete().eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("id", commentId);

  if (delErr) throw bad(400, delErr.message);

  const { error: evDelErr1 } = await a.from("ticket_events").delete().eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("type", "comment").eq("payload->>commentId", commentId);

  if (evDelErr1) throw bad(400, evDelErr1.message);

  const { error: evDelErr2 } = await a
    .from("ticket_events")
    .delete()
    .eq("org_id", me.org_id)
    .eq("ticket_id", ticketId)
    .eq("type", "comment_updated")
    .eq("payload->>commentId", commentId);

  if (evDelErr2) throw bad(400, evDelErr2.message);

  const updatedAt = nowIso();
  const { error: touchErr } = await a.from("tickets").update({ updated_at: updatedAt }).eq("org_id", me.org_id).eq("id", ticketId);

  if (touchErr) throw bad(400, touchErr.message);

  return { ok: true };
});
