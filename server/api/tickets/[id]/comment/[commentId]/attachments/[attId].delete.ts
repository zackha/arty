import { admin, bad, meLite, mustUid, param } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  await mustUid(event);
  const a = admin(event);

  param(event, "id");
  const commentId = param(event, "commentId");
  const attId = param(event, "attId");
  const { data: att, error: getErr } = await a.from("comment_attachments").select("id, comment_id").eq("org_id", me.org_id).eq("id", attId).maybeSingle();

  if (getErr) throw bad(400, getErr.message);
  if (!att) throw bad(404, "Attachment not found");
  if (att.comment_id !== commentId) throw bad(400, "Attachment not in this comment");

  const { error } = await a.from("comment_attachments").delete().eq("org_id", me.org_id).eq("id", attId);

  if (error) throw bad(400, error.message);

  return { ok: true };
});
