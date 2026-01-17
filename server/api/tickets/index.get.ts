import { admin, bad, mustUid, meLite } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const a = admin(event);

  const { data, error } = await a
    .from("tickets")
    .select("id, title, priority, status, created_at, updated_at, created_by, assigned_to")
    .eq("org_id", me.org_id)
    .or(`assigned_to.eq.${uid},created_by.eq.${uid}`)
    .order("updated_at", { ascending: false });

  if (error) throw bad(400, error.message);

  return { tickets: data ?? [] };
});
