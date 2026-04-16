import { admin, bad, meLite, mustUid } from "~~/server/lib/app";
import { buildTicketVisibilityOrFilter, listUsersInSupervisedTeams } from "~~/server/lib/ticket-access";

const TICKET_SELECT = "id, number, title, description, priority, status, created_at, updated_at, created_by, assigned_to, comment_count, attachment_count";

const USER_SELECT = "auth_user_id, first_name, last_name, email, role, avatar_path";

export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const uid = await mustUid(event);
  const a = admin(event);
  const supervisedUserIds = await listUsersInSupervisedTeams(a, me.org_id, uid);

  const q = a.from("tickets").select(TICKET_SELECT).eq("org_id", me.org_id).or(buildTicketVisibilityOrFilter(uid, supervisedUserIds)).order("updated_at", { ascending: false });

  const { data, error } = await q;
  if (error) throw bad(400, error.message);

  const tickets = data ?? [];
  if (!tickets.length) return { tickets: [] };

  const ticketIds = tickets.map((t) => t.id);
  const userIds = [...new Set(tickets.flatMap((t) => [t.created_by, t.assigned_to]).filter((x): x is string => !!x))];

  const [usersResult, seenResult] = await Promise.all([
    userIds.length ? a.from("users").select(USER_SELECT).eq("org_id", me.org_id).in("auth_user_id", userIds) : Promise.resolve({ data: [], error: null }),
    a.from("ticket_events").select("ticket_id, created_at").eq("org_id", me.org_id).eq("actor_id", uid).eq("type", "seen").in("ticket_id", ticketIds),
  ]);

  if (usersResult.error) throw bad(400, usersResult.error.message);
  if (seenResult.error) throw bad(400, seenResult.error.message);

  const byId = new Map((usersResult.data ?? []).map((u) => [u.auth_user_id, u]));
  const lastSeenAt = new Map((seenResult.data ?? []).map((r) => [r.ticket_id, r.created_at]));

  return {
    tickets: tickets.map((t) => {
      const seenAt = lastSeenAt.get(t.id) ?? null;
      const is_unread = !seenAt || new Date(t.updated_at) > new Date(seenAt);
      return {
        ...t,
        is_unread,
        created_by_user: (t.created_by && byId.get(t.created_by)) ?? null,
        assigned_to_user: (t.assigned_to && byId.get(t.assigned_to)) ?? null,
      };
    }),
  };
});
