import { getQuery } from "h3";
import { admin, bad, meLite, mustUid } from "~~/server/utils/app";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const meId = await mustUid(event);
  const a = admin(event);

  const { scope } = getQuery(event) as { scope?: "incoming" | "mine" };

  let q = a
    .from("tickets")
    .select("id, title, priority, status, created_at, updated_at, created_by, assigned_to")
    .eq("org_id", me.org_id)
    .order("updated_at", { ascending: false });

  if (scope === "incoming") q = q.neq("created_by", meId);
  if (scope === "mine") q = q.eq("created_by", meId);

  const { data: tickets, error } = await q;

  if (error) throw bad(400, error.message);

  const list = tickets ?? [];
  const ids = Array.from(new Set(list.flatMap((t) => [t.created_by, t.assigned_to]).filter(Boolean)));

  if (!ids.length) return { tickets: [] };

  const { data: users, error: uErr } = await a
    .from("users")
    .select("auth_user_id, first_name, last_name, email, role, avatar_path")
    .eq("org_id", me.org_id)
    .in("auth_user_id", ids);

  if (uErr) throw bad(400, uErr.message);

  const byId = new Map((users ?? []).map((u) => [u.auth_user_id, u]));

  return {
    tickets: list.map((t) => ({
      ...t,
      created_by_user: byId.get(t.created_by) ?? null,
      assigned_to_user: byId.get(t.assigned_to) ?? null,
    })),
  };
});
