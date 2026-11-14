import { serverSupabaseClient } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

const parseList = (v: unknown) => (v && typeof v === "string" ? v.split(",").filter(Boolean) : null);

export default defineEventHandler(async (event) => {
  await mustUid(event);
  const q = getQuery(event);

  // Closed tickets a page at a time: how many, and after which one. The cursor is the row's updated_at and id together;
  // half of it would page from nowhere.
  const closedLimit = q.closed_limit === undefined ? undefined : Number(q.closed_limit);
  if (closedLimit !== undefined && !(Number.isInteger(closedLimit) && closedLimit > 0)) throw bad(400, "Invalid closed_limit");
  const closedAfter = q.closed_after ? String(q.closed_after) : undefined;
  const closedAfterId = q.closed_after_id ? String(q.closed_after_id) : undefined;
  if (!closedAfter !== !closedAfterId) throw bad(400, "closed_after and closed_after_id go together");

  const supa = await serverSupabaseClient(event);
  const { data, error } = await supa.rpc("list_tickets", {
    p_search: q.search ? String(q.search).trim() || undefined : undefined,
    p_number: q.number ? parseInt(String(q.number)) || undefined : undefined,
    p_statuses: parseList(q.statuses) ?? undefined,
    p_priorities: parseList(q.priorities) ?? undefined,
    p_creator_ids: parseList(q.creator_ids) ?? undefined,
    p_assignee_ids: parseList(q.assignee_ids) ?? undefined,
    p_team_ids: parseList(q.team_ids) ?? undefined,
    p_unread: q.unread === "1",
    p_keep_ids: parseList(q.keep_ids) ?? undefined,
    p_closed_limit: closedLimit,
    p_closed_after_updated_at: closedAfter,
    p_closed_after_id: closedAfterId,
  });

  if (error) throw bad(400, error.message);

  return { tickets: data ?? [] };
});
