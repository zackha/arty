import { serverSupabaseClient } from "#supabase/server";
import { admin, bad, meLite } from "~~/server/lib/app";
import { buildDailyBrief, type BriefReading } from "~~/server/lib/brief";

// The signed-in person's daily brief. `today` is the client's local date, so "today" and durations match what
// they see on their clock. Reads tickets through list_tickets, which doesn't mark anything read.
export default defineEventHandler(async (event) => {
  const me = await meLite(event);
  const q = getQuery(event);
  const today = typeof q.today === "string" && /^\d{4}-\d{2}-\d{2}$/.test(q.today) ? q.today : new Date().toISOString().slice(0, 10);

  const { data: org, error: orgErr } = await admin(event).from("organizations").select("ai_brief_enabled").eq("id", me.org_id).maybeSingle();
  if (orgErr) throw bad(400, orgErr.message);
  if (!org?.ai_brief_enabled) return { enabled: false as const };

  const supa = await serverSupabaseClient(event);
  const [ticketsRes, readingsRes, usersRes] = await Promise.all([
    supa.rpc("list_tickets", { p_statuses: ["open", "in_progress", "resolved"] }),
    supa.from("ticket_briefs").select("ticket_id, brief, source_at").eq("org_id", me.org_id),
    supa.from("users").select("auth_user_id, first_name, last_name").eq("org_id", me.org_id),
  ]);
  const failed = ticketsRes.error ?? readingsRes.error ?? usersRes.error;
  if (failed) throw bad(400, failed.message);

  const brief = buildDailyBrief({
    me: me.auth_user_id,
    today,
    tickets: (ticketsRes.data ?? []).map((t) => ({ ...t, last_event: t.last_event as { actor_id: string; created_at: string } | null })),
    readings: (readingsRes.data ?? []) as BriefReading[],
  });
  const people = Object.fromEntries((usersRes.data ?? []).map((u) => [u.auth_user_id, `${u.first_name} ${u.last_name}`.trim()]));

  return { enabled: true as const, today, ...brief, people };
});
