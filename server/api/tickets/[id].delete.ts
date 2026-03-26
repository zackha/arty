import { admin, bad, meLite, mustUid } from "~~/server/lib/app";
import { removeStoragePaths } from "~~/server/lib/storage";
import { assertTicketAccess } from "~~/server/lib/ticket-access";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const a = admin(event);

  const id = event.context.params?.id as string;

  // 1) ticket var mı + org aynı mı?
  const { data: ticket, error: tErr } = await a.from("tickets").select("id, created_by, assigned_to").eq("org_id", me.org_id).eq("id", id).maybeSingle();

  if (tErr) throw bad(400, tErr.message);
  if (!ticket) throw bad(404, "Ticket not found");
  await assertTicketAccess(a, me.org_id, uid, ticket);

  // 2) Ticket'a ait ticket dosyaları -> storage delete
  const { data: tAtts, error: taErr } = await a.from("ticket_attachments").select("path").eq("org_id", me.org_id).eq("ticket_id", id);

  if (taErr) throw bad(400, taErr.message);

  const ticketPaths = (tAtts ?? []).map((x) => x.path).filter(Boolean);
  await removeStoragePaths(a.storage, "ticket-attachments", ticketPaths);

  // 3) Ticket'a ait yorum dosyaları -> storage delete
  const { data: cAtts, error: caErr } = await a.from("ticket_comment_attachments").select("path").eq("org_id", me.org_id).eq("ticket_id", id);

  if (caErr) throw bad(400, caErr.message);

  const commentPaths = (cAtts ?? []).map((x) => x.path).filter(Boolean);
  await removeStoragePaths(a.storage, "ticket-attachments", commentPaths);

  // 4) Ticket sil (yorumlar + comment dosyaları + events vs. DB'de otomatik siliniyor varsayımı)
  const { error: delErr } = await a.from("tickets").delete().eq("org_id", me.org_id).eq("id", id);
  if (delErr) throw bad(400, delErr.message);

  return { ok: true };
});
