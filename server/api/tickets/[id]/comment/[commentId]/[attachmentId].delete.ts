import { admin, bad, meLite, mustUid } from "~~/server/lib/app";
import { removeStoragePaths } from "~~/server/lib/storage";
import { assertTicketAccess } from "~~/server/lib/ticket-access";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const a = admin(event);

  const ticketId = String(event.context.params?.id || "");
  const attachmentId = String(event.context.params?.attachmentId || "");

  const { data: ticket, error: ticketErr } = await a.from("tickets").select("created_by, assigned_to").eq("org_id", me.org_id).eq("id", ticketId).maybeSingle();
  if (ticketErr) throw bad(400, ticketErr.message);
  if (!ticket) throw bad(404, "Ticket not found");
  await assertTicketAccess(a, me.org_id, uid, ticket);

  // 1) find attachment (get path)
  const { data: att, error: fErr } = await a
    .from("ticket_comment_attachments")
    .select("id, path")
    .eq("org_id", me.org_id)
    .eq("ticket_id", ticketId)
    .eq("id", attachmentId)
    .maybeSingle();

  if (fErr) throw bad(400, fErr.message);
  if (!att) throw bad(404, "Attachment not found");

  // 2) delete file from storage
  await removeStoragePaths(a.storage, "ticket-attachments", [att.path]);

  // 3) delete db row
  const { error: dErr } = await a.from("ticket_comment_attachments").delete().eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("id", attachmentId);

  if (dErr) throw bad(400, dErr.message);

  return { ok: true };
});
