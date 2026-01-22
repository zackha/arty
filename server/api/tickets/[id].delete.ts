import { admin, bad, meLite, param } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const a = admin(event);

  const id = param(event, "id");
  const { data: ticket, error: tErr } = await a.from("tickets").select("id, created_by, assigned_to").eq("org_id", me.org_id).eq("id", id).maybeSingle();

  if (tErr) throw bad(400, tErr.message);
  if (!ticket) throw bad(404, "Ticket not found");

  const { error: delErr } = await a.from("tickets").delete().eq("org_id", me.org_id).eq("id", id);
  if (delErr) throw bad(400, delErr.message);

  return { ok: true };
});
