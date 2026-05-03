import { serverSupabaseClient } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

const parseList = (v: unknown) => (v && typeof v === "string" ? v.split(",").filter(Boolean) : null);

export default defineEventHandler(async (event) => {
  await mustUid(event);
  const q = getQuery(event);
  const limit = Math.min(Number(q.limit ?? 30), 100);

  const supa = await serverSupabaseClient(event);
  const { data, error } = await supa.rpc("list_tickets", {
    p_limit: limit + 1,
    p_after_grp: q.after_grp ? Number(q.after_grp) : undefined,
    p_after_pri: q.after_pri ? Number(q.after_pri) : undefined,
    p_after_created_at: q.after_created_at ? String(q.after_created_at) : undefined,
    p_after_id: q.after_id ? String(q.after_id) : undefined,
    p_search: q.search ? String(q.search).trim() || undefined : undefined,
    p_statuses: parseList(q.statuses) ?? undefined,
    p_priorities: parseList(q.priorities) ?? undefined,
    p_creator_ids: parseList(q.creator_ids) ?? undefined,
    p_assignee_ids: parseList(q.assignee_ids) ?? undefined,
    p_team_ids: parseList(q.team_ids) ?? undefined,
  });

  if (error) throw bad(400, error.message);

  const tickets = data ?? [];
  const hasMore = tickets.length > limit;
  if (hasMore) tickets.pop();

  const last = tickets.at(-1);
  const nextCursor = hasMore && last ? { after_grp: String(last.sort_group), after_pri: String(last.priority_order), after_created_at: last.created_at, after_id: last.id } : null;

  return { tickets, nextCursor };
});
