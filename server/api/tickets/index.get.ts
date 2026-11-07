import { serverSupabaseClient } from "#supabase/server";
import { bad, mustUid } from "~~/server/lib/app";

const parseList = (v: unknown) => (v && typeof v === "string" ? v.split(",").filter(Boolean) : null);

export default defineEventHandler(async (event) => {
  await mustUid(event);
  const q = getQuery(event);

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
  });

  if (error) throw bad(400, error.message);

  return { tickets: data ?? [] };
});
