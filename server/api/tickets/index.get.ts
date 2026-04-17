import { admin, bad, meLite, mustUid } from "~~/server/lib/app";
import { buildTicketVisibilityOrFilter, listUsersInSupervisedTeams } from "~~/server/lib/ticket-access";

const TICKET_SELECT = "id, number, title, description, priority, status, created_at, updated_at, created_by, assigned_to, comment_count, attachment_count, seen";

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

  const userIds = [...new Set(tickets.flatMap((t) => [t.created_by, t.assigned_to]).filter((x): x is string => !!x))];

  const { data: usersData, error: usersError } = userIds.length
    ? await a.from("users").select(USER_SELECT).eq("org_id", me.org_id).in("auth_user_id", userIds)
    : { data: [], error: null };

  if (usersError) throw bad(400, usersError.message);

  const byId = new Map((usersData ?? []).map((u) => [u.auth_user_id, u]));

  return {
    tickets: tickets.map(({ seen, ...t }) => ({
      ...t,
      is_unread: !((seen as any[]) ?? []).some((e: any) => e.user_id === uid),
      created_by_user: (t.created_by && byId.get(t.created_by)) ?? null,
      assigned_to_user: (t.assigned_to && byId.get(t.assigned_to)) ?? null,
    })),
  };
});
