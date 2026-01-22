import { admin, bad, mustUid, meLite } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  await mustUid(event);
  const a = admin(event);

  const ticketId = event.context.params?.id as string;
  const attId = event.context.params?.attId as string;

  if (!ticketId || !attId) throw bad(400, "Missing id");

  const { error } = await a.from("ticket_attachments").delete().eq("org_id", me.org_id).eq("ticket_id", ticketId).eq("id", attId);

  if (error) throw bad(400, error.message);

  return { ok: true };
});
