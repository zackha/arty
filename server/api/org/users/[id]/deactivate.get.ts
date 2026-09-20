import { admin, bad, mustManager } from "~~/server/lib/app";

export default defineEventHandler(async (event) => {
  const me = await mustManager(event);
  const id = event.context.params?.id;
  if (!id) throw bad(400, "Missing user id");

  const a = admin(event);
  const { count, error } = await a.from("tickets").select("id", { count: "exact", head: true }).eq("org_id", me.org_id).eq("assigned_to", id).neq("status", "closed");

  if (error) throw bad(400, error.message);

  return { activeTicketCount: count ?? 0 };
});
