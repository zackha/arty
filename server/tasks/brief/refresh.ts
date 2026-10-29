import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "~~/shared/types/database.types";
import { BRIEF_MODEL, BRIEF_PROMPT_VERSION, extractTicketBrief, type BriefInput, type BriefThreadItem } from "~~/server/lib/ticket-brief";

type Admin = ReturnType<typeof createClient<Database>>;
type BriefRow = Database["public"]["Tables"]["ticket_briefs"]["Row"];

// Tickets read per run (every minute); a backlog drains a few at a time.
const BATCH = 5;
// The AI sees every active member, so someone written only by name ("Berat Bey") is still known as a colleague;
// a bigger organization lists only the people the ticket involves.
const MAX_PEOPLE = 200;

const plain = (markdown: string) => markdown.replace(MENTION_REGEX, "@$2").trim();
const mentionIds = (markdown: string) => [...markdown.matchAll(MENTION_REGEX)].map((m) => m[1]!);

function eventText(type: string, payload: any, name: (id: string) => string) {
  const p = payload ?? {};
  if (type === "status_changed") return `status ${p.from} → ${p.to}${p.ai ? " (set by AI)" : ""}`;
  if (type === "assignee_changed") return `assignee ${name(p.from)} → ${name(p.to)}`;
  if (type === "priority_changed") return `priority ${p.from} → ${p.to}`;
  if (type === "updated") return "ticket edited";
  return null;
}

async function loadInput(a: Admin, row: BriefRow): Promise<{ input: BriefInput; sourceAt: string } | null> {
  const [ticketRes, commentsRes, eventsRes] = await Promise.all([
    a.from("tickets").select("number, title, description, status, priority, created_at, created_by, assigned_to").eq("org_id", row.org_id).eq("id", row.ticket_id).maybeSingle(),
    a.from("ticket_comments").select("id, author_id, body, created_at").eq("org_id", row.org_id).eq("ticket_id", row.ticket_id).order("created_at"),
    a.from("ticket_events").select("id, actor_id, type, payload, created_at").eq("org_id", row.org_id).eq("ticket_id", row.ticket_id).order("created_at"),
  ]);
  // A partial thread would give a wrong brief; the run fails and the ticket is retried.
  const failed = ticketRes.error ?? commentsRes.error ?? eventsRes.error;
  if (failed) throw failed;
  const ticket = ticketRes.data;
  if (!ticket) return null;
  const comments = commentsRes.data ?? [];
  const events = eventsRes.data ?? [];

  const ids = new Set([ticket.created_by, ticket.assigned_to, ...mentionIds(ticket.description)]);
  for (const c of comments) [c.author_id, ...mentionIds(c.body)].forEach((id) => ids.add(id));
  for (const e of events) [e.actor_id, (e.payload as any)?.from, (e.payload as any)?.to].forEach((id) => typeof id === "string" && ids.add(id));
  const { data: users, error: usersErr } = await a.from("users").select("auth_user_id, first_name, last_name, deactivated_at").eq("org_id", row.org_id);
  if (usersErr) throw usersErr;
  const active = (users ?? []).filter((u) => !u.deactivated_at);
  const listed = (users ?? []).filter((u) => ids.has(u.auth_user_id) || (active.length <= MAX_PEOPLE && !u.deactivated_at));
  const people = listed.map((u) => ({ id: u.auth_user_id, name: `${u.first_name} ${u.last_name}`.trim() }));
  const name = (id: string) => people.find((p) => p.id === id)?.name ?? "?";

  const thread: BriefThreadItem[] = [
    ...comments.map((c) => ({ id: c.id, kind: "comment" as const, at: c.created_at, actorId: c.author_id, text: plain(c.body) })),
    ...events.flatMap((e) => {
      const text = eventText(e.type, e.payload, name);
      return text ? [{ id: e.id, kind: "event" as const, at: e.created_at, actorId: e.actor_id, text }] : [];
    }),
  ].sort((x, y) => x.at.localeCompare(y.at));

  return {
    input: {
      today: new Date().toISOString().slice(0, 10),
      ticket: {
        number: ticket.number,
        title: ticket.title,
        description: plain(ticket.description),
        status: ticket.status,
        priority: ticket.priority,
        createdAt: ticket.created_at,
        createdBy: ticket.created_by,
        assignedTo: ticket.assigned_to,
      },
      people,
      thread,
    },
    sourceAt: thread.at(-1)?.at ?? ticket.created_at,
  };
}

async function refresh(a: Admin, claude: Anthropic, row: BriefRow) {
  try {
    const loaded = await loadInput(a, row);
    if (!loaded) return;
    const { brief, usage } = await extractTicketBrief(claude, loaded.input);
    console.log(`brief #${loaded.input.ticket.number}: ${usage.input_tokens} in, ${usage.output_tokens} out`);
    const { error: saveErr } = await a
      .from("ticket_briefs")
      .update({
        brief,
        model: BRIEF_MODEL,
        prompt_version: BRIEF_PROMPT_VERSION,
        source_at: loaded.sourceAt,
        claimed_at: null,
        attempts: 0,
        error: null,
        updated_at: new Date().toISOString(),
      })
      .eq("ticket_id", row.ticket_id);
    if (saveErr) throw saveErr;
    // A change that arrived while the AI was reading moved stale_at on: the ticket stays stale for the next run, and
    // its 30-minute limit for busy tickets starts again from now.
    const fresh = a.from("ticket_briefs").update({ stale_at: null, stale_since: null }).eq("ticket_id", row.ticket_id);
    const { data: cleared, error: clearErr } = await (row.stale_at ? fresh.eq("stale_at", row.stale_at) : fresh.is("stale_at", null)).select("ticket_id");
    if (clearErr) throw clearErr;
    if (!cleared.length) await a.from("ticket_briefs").update({ stale_since: new Date().toISOString() }).eq("ticket_id", row.ticket_id);
  } catch (e: any) {
    console.error(`brief refresh failed for ticket ${row.ticket_id}:`, e);
    await a
      .from("ticket_briefs")
      .update({ claimed_at: null, attempts: row.attempts + 1, error: String(e?.message ?? e).slice(0, 500) })
      .eq("ticket_id", row.ticket_id);
  }
}

export default defineTask({
  meta: { name: "brief:refresh", description: "Re-read changed tickets for the daily brief" },
  async run() {
    const config = useRuntimeConfig();
    if (!config.anthropicApiKey) return { result: "skipped: no Anthropic key" };

    const a = createClient<Database>(config.public.supabase.url, config.supabase.secretKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data: rows, error } = await a.rpc("claim_stale_ticket_briefs", { p_limit: BATCH, p_prompt_version: BRIEF_PROMPT_VERSION });
    if (error) throw error;

    const claude = new Anthropic({ apiKey: config.anthropicApiKey });
    await Promise.all((rows ?? []).map((row) => refresh(a, claude, row)));
    return { result: `${rows?.length ?? 0} tickets read` };
  },
});
