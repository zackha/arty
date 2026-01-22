import { admin, bad, mustUid, meLite } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  await mustUid(event);
  const a = admin(event);

  const ticketId = event.context.params?.id as string;
  const commentId = event.context.params?.commentId as string;
  const attId = event.context.params?.attId as string;

  if (!ticketId || !commentId || !attId) throw bad(400, "Missing id");

  // güvenlik: bu attachment gerçekten bu comment'e mi ait + aynı org mu?
  const { data: att, error: getErr } = await a.from("comment_attachments").select("id, comment_id").eq("org_id", me.org_id).eq("id", attId).maybeSingle();

  if (getErr) throw bad(400, getErr.message);
  if (!att) throw bad(404, "Attachment not found");
  if (att.comment_id !== commentId) throw bad(400, "Attachment not in this comment");

  const { error } = await a.from("comment_attachments").delete().eq("org_id", me.org_id).eq("id", attId);

  if (error) throw bad(400, error.message);

  return { ok: true };
});
