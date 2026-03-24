import { admin, bad, meLite, mustUid } from "~~/server/lib/app";
import { buildTicketVisibilityOrFilter, listUsersInSupervisedTeams } from "~~/server/lib/ticket-access";

const TICKET_SELECT = "id, number, title, description, priority, status, created_at, updated_at, created_by, assigned_to, comment_count, attachment_count";

const USER_SELECT = "auth_user_id, first_name, last_name, email, role, avatar_path";

export default defineCachedEventHandler(
  async (event) => {
    const me = await meLite(event);
    const uid = await mustUid(event);
    const a = admin(event);
    const supervisedUserIds = await listUsersInSupervisedTeams(a, me.org_id, uid);

    const q = a
      .from("tickets_with_counts")
      .select(TICKET_SELECT)
      .eq("org_id", me.org_id)
      .or(buildTicketVisibilityOrFilter(uid, supervisedUserIds))
      .order("updated_at", { ascending: false });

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
  },
  {
    name: "api/tickets",
    async getKey(event) {
      const id = await mustUid(event);
      return ["tickets", id].join("/");
    },
    swr: false,
    maxAge: 60,
  },
);
