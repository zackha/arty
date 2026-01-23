import { admin, bad, meLite } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const a = admin(event);

  const ticketId = String(event.context.params?.id || "");
  const attachmentId = String(event.context.params?.attachmentId || "");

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
  const { error: sErr } = await a.storage.from("ticket-attachments").remove([att.path]);
  if (sErr) throw bad(400, sErr.message);

  // 3) delete db row
  const { error: dErr } = await a.from("ticket_comment_attachments").delete().eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("id", attachmentId);

  if (dErr) throw bad(400, dErr.message);

  return { ok: true };
});
