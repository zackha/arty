import { serverSupabaseClient } from "#supabase/server";
import { admin, bad, meLite } from "~~/server/lib/app";
import { buildDailyBrief, type BriefReading, type BriefTicket } from "~~/server/lib/brief";
import type { DailyBriefResponse } from "~~/shared/types";
import type { Database } from "~~/shared/types/database.types";

// The signed-in person's daily brief. `today` is the client's local date, so "today" and durations match what
// they see on their clock. Reads tickets through list_tickets, which doesn't mark anything read.
export default defineEventHandler(async (event): Promise<DailyBriefResponse> => {
  const me = await meLite(event);
  const q = getQuery(event);
  const today = typeof q.today === "string" && /^\d{4}-\d{2}-\d{2}$/.test(q.today) ? q.today : new Date().toISOString().slice(0, 10);

  const { data: org, error: orgErr } = await admin(event).from("organizations").select("ai_brief_enabled").eq("id", me.org_id).maybeSingle();
  if (orgErr) throw bad(400, orgErr.message);
  if (!org?.ai_brief_enabled) return { enabled: false };

  const supa = await serverSupabaseClient<Database>(event);
  const [ticketsRes, readingsRes] = await Promise.all([
    supa.rpc("list_tickets", { p_statuses: ["open", "in_progress", "resolved"] }),
    supa.from("ticket_briefs").select("ticket_id, brief, source_at").eq("org_id", me.org_id),
  ]);
  const failed = ticketsRes.error ?? readingsRes.error;
  if (failed) throw bad(400, failed.message);

  const brief = buildDailyBrief({
    me: me.auth_user_id,
    today,
    tickets: (ticketsRes.data ?? []).map((t) => ({ ...t, last_event: t.last_event as BriefTicket["last_event"] })),
    readings: (readingsRes.data ?? []) as BriefReading[],
  });
  // Who wrote each quote and when, so a quote reads like the message it came from; and who passed the move on
  const items = [...brief.expected, ...brief.done, ...brief.stuck];
  const commentIds = [...new Set(items.flatMap((i) => [...i.quotes.map((q) => q.id), i.since_id ?? ""]).filter((id) => id && id !== "description"))];
  const { data: comments, error: commentsErr } = commentIds.length
    ? await supa.from("ticket_comments").select("id, author_id, created_at").in("id", commentIds)
    : { data: [], error: null };
  if (commentsErr) throw bad(400, commentsErr.message);
  const byComment = new Map((comments ?? []).map((c) => [c.id, { by: c.author_id, at: c.created_at }]));
  const byTicket = new Map((ticketsRes.data ?? []).map((t) => [t.id, { by: t.created_by, at: t.created_at }]));
  const withSources = (i: (typeof items)[number]) => ({
    ...i,
    since_by: (i.since_id && byComment.get(i.since_id)?.by) ?? byTicket.get(i.ticket_id)?.by ?? null,
    quotes: i.quotes.map((q) => ({ ...q, ...(q.id === "description" ? byTicket.get(i.ticket_id) : byComment.get(q.id)) })),
  });

  return {
    enabled: true,
    today,
    ...brief,
    expected: brief.expected.map(withSources),
    done: brief.done.map(withSources),
    stuck: brief.stuck.map(withSources),
  };
});
