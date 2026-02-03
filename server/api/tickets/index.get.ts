import { getQuery } from "h3";
import { admin, bad, meLite, mustUid } from "~~/server/utils/app";

const TICKET_SELECT = "id, title, description, priority, status, created_at, updated_at, created_by, assigned_to, comment_count, attachment_count, has_attachments";

const USER_SELECT = "auth_user_id, first_name, last_name, email, role, avatar_path";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const meId = await mustUid(event);
  const a = admin(event);

  const { scope } = getQuery(event) as { scope?: "incoming" | "mine" };

  let q = a.from("tickets_with_counts").select(TICKET_SELECT).eq("org_id", me.org_id).order("updated_at", { ascending: false });
  if (scope === "incoming") q = q.neq("created_by", meId);
  if (scope === "mine") q = q.eq("created_by", meId);

  const { data, error } = await q;
  if (error) throw bad(400, error.message);

  const tickets = data ?? [];
  if (!tickets.length) return { tickets: [] };

  const idSet = new Set<string>();
  for (const t of tickets) {
    if (t.created_by) idSet.add(t.created_by);
    if (t.assigned_to) idSet.add(t.assigned_to);
  }
  const ids = [...idSet];

  if (!ids.length) {
    return {
      tickets: tickets.map((t) => ({ ...t, created_by_user: null, assigned_to_user: null })),
    };
  }

  const { data: users, error: uErr } = await a.from("users").select(USER_SELECT).eq("org_id", me.org_id).in("auth_user_id", ids);
  if (uErr) throw bad(400, uErr.message);

  const byId = new Map((users ?? []).map((u) => [u.auth_user_id, u]));

  return {
    tickets: tickets.map((t) => ({
      ...t,
      created_by_user: (t.created_by && byId.get(t.created_by)) ?? null,
      assigned_to_user: (t.assigned_to && byId.get(t.assigned_to)) ?? null,
    })),
  };
});
