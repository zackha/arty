import { admin, bad, mustUid, meLite } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const a = admin(event);

  const id = event.context.params?.id as string;

  // ticket var mı + org aynı mı?
  const { data: ticket, error: tErr } = await a.from("tickets").select("id, created_by, assigned_to").eq("org_id", me.org_id).eq("id", id).maybeSingle();

  if (tErr) throw bad(400, tErr.message);
  if (!ticket) throw bad(404, "Ticket not found");

  // üye mi? (created_by veya assigned_to)
  const isMember = ticket.created_by === uid || ticket.assigned_to === uid;
  if (!isMember) throw bad(403, "Forbidden");

  const { error: delErr } = await a.from("tickets").delete().eq("org_id", me.org_id).eq("id", id);
  if (delErr) throw bad(400, delErr.message);

  return { ok: true };
});
