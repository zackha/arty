import { admin, bad, meLite } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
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
  const { data: c, error: cErr } = await a.from("ticket_comments").select("id").eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("id", commentId).maybeSingle();

  if (cErr) throw bad(400, cErr.message);
  if (!c) throw bad(404, "Comment not found");

  // ✅ 3.5) Bu comment'e ait dosyaları bul + Storage'dan sil
  const { data: atts, error: attErr } = await a.from("ticket_comment_attachments").select("path").eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("comment_id", commentId);

  if (attErr) throw bad(400, attErr.message);

  const paths = (atts ?? []).map((x) => x.path).filter(Boolean);

  if (paths.length) {
    const { error: sErr } = await a.storage.from("ticket-attachments").remove(paths);
    if (sErr) throw bad(400, sErr.message);
  }

  // 4) Comment satırını sil
  // (DB'de ON DELETE CASCADE varsa ticket_comment_attachments satırları da gider)
  const { error: delErr } = await a.from("ticket_comments").delete().eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("id", commentId);

  if (delErr) throw bad(400, delErr.message);

  // 5) Timeline'dan tamamen kaybolsun: comment event'ini de sil
  const { error: evDelErr1 } = await a.from("ticket_events").delete().eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("type", "comment").eq("payload->>commentId", commentId);

  if (evDelErr1) throw bad(400, evDelErr1.message);

  // 6) Bu comment'e ait comment_updated event'lerini de sil (temiz kalsın)
  const { error: evDelErr2 } = await a
    .from("ticket_events")
    .delete()
    .eq("org_id", me.org_id)
    .eq("ticket_id", ticketId)
    .eq("type", "comment_updated")
    .eq("payload->>commentId", commentId);

  if (evDelErr2) throw bad(400, evDelErr2.message);

  // 7) Ticket updated_at dokun
  const updatedAt = new Date().toISOString();
  const { error: touchErr } = await a.from("tickets").update({ updated_at: updatedAt }).eq("org_id", me.org_id).eq("id", ticketId);

  if (touchErr) throw bad(400, touchErr.message);

  return { ok: true };
});
