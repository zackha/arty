// Builds one person's daily brief from the tickets they can see and the AI's reading of each ticket
// (ticket_briefs, written by server/tasks/brief/refresh.ts). Plain rules, no AI: the same tickets and readings give
// everyone the same facts, grouped by what each person has to do. Only plain imports, so a local script can run it.
import { daysSince } from "../../shared/utils/brief";
import type { TicketBrief } from "./ticket-brief";

export type BriefTicket = {
  id: string;
  number: number;
  title: string;
  status: string;
  created_at: string;
  created_by: string;
  assigned_to: string;
  last_event: { type: string; actor_id: string; created_at: string } | null;
};
export type BriefReading = { ticket_id: string; brief: TicketBrief | null; source_at: string | null };

export type BriefItem = {
  ticket_id: string;
  number: number;
  title: string;
  summary: string;
  action: TicketBrief["next"]["action"];
  object: string | null;
  holder: { user_id: string | null; outsider: string | null };
  // The comment that passed the move to its holder, and when; durations are counted from here
  since_id: string | null;
  waiting_since: string;
  impact: TicketBrief["impact"];
  // Set when the item comes from an issue the person can settle rather than from the next move
  issue: { kind: string; text: string } | null;
  // For a finished ticket still in someone's list: the status that closes it out
  status_to: "resolved" | "closed" | null;
  // What a done button posts for the person, when the reading has words for it
  done: { label: string; note: string } | null;
  // The nearest dated item within a week, when the ticket has one
  due: string | null;
  issues: TicketBrief["issues"];
  quotes: TicketBrief["quotes"];
};
export type BriefDayItem = { ticket_id: string; number: number; label: string; amount: string | null; value: number | null; kind: string; official: boolean; disputed: boolean };
// total: what the day's payments add up to (cheques and deadlines aren't counted)
export type BriefDay = { date: string | null; month: string | null; items: BriefDayItem[]; total: number | null };
export type DailyBrief = {
  expected: BriefItem[];
  done: BriefItem[];
  stuck: BriefItem[];
  calendar: BriefDay[];
  // Tickets that ask nothing of the person right now
  info: number;
  // Tickets the AI hasn't read yet
  unread: number;
};

const STUCK_DAYS = 7;
// A customer or supplier waiting can't sit as long
const STUCK_DAYS_OUTSIDE = 3;
const CALENDAR_DAYS = 30;
const CALENDAR_DAYS_OFFICIAL = 90;
// A ticket waiting on a later deadline or meeting asks nothing of anyone until this close to it
const DATE_BOUND_DAYS = 7;
const ISSUE_KINDS = new Set(["unanswered", "contradiction", "wrong_date"]);
// Someone waiting for something to happen first is left alone while the ticket moves, and asked again once it has
// been quiet this long
const WAIT_QUIET_DAYS = 14;
// What the AI reads again when it changes (the brief_stale triggers); a priority change, for one, isn't
const READ_EVENTS = new Set(["comment", "comment_updated", "updated", "status_changed", "assignee_changed"]);
const IMPACT_RANK: Record<string, number> = { official: 0, outside_party: 1, money: 2, blocks_person: 3, internal: 4 };

const DAY = 86_400_000;
const addDays = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

// "113.306.- TL", "₺48.920", "68.016,28 TL." → 113306, 48920, 68016.28; null when it can't be read as one figure
export function parseAmount(text: string | null) {
  if (!text) return null;
  const n = text.match(/\d[\d.,]*\d|\d/g);
  if (!n || n.length !== 1) return null;
  let s = n[0]!;
  if (s.includes(",") && s.includes(".")) s = s.replace(/\./g, "").replace(",", ".");
  else if (s.includes(",")) s = /,\d{1,2}$/.test(s) ? s.replace(",", ".") : s.replace(/,/g, "");
  else if (/\.\d{3}(\.|$)/.test(s)) s = s.replace(/\./g, "");
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
}

export function buildDailyBrief({ me, today, tickets, readings }: { me: string; today: string; tickets: BriefTicket[]; readings: BriefReading[] }): DailyBrief {
  const byTicket = new Map(readings.map((r) => [r.ticket_id, r]));
  const expected: BriefItem[] = [];
  const done: BriefItem[] = [];
  const stuck: BriefItem[] = [];
  const days = new Map<string, BriefDay>();
  const seen = new Set<string>();
  let info = 0;
  let unread = 0;

  for (const t of tickets) {
    if (t.status === "closed") continue;
    const reading = byTicket.get(t.id);
    const b = reading?.brief;
    if (!b) {
      unread++;
      continue;
    }

    // Upcoming dated items, whatever the person's part in the ticket
    let dated = false;
    for (const d of b.dated) {
      const horizon = addDays(today, d.official ? CALENDAR_DAYS_OFFICIAL : CALENDAR_DAYS);
      const inRange = d.date ? d.date >= today && d.date <= horizon : !!d.month && d.month >= today.slice(0, 7) && d.month <= horizon.slice(0, 7);
      if (!inRange) continue;
      // The same payment written in two tickets is counted once
      const key = `${d.date ?? d.month}|${parseAmount(d.amount) ?? ""}|${d.label.split(/\s/)[0]?.toLocaleLowerCase("tr")}`;
      if (seen.has(key)) continue;
      seen.add(key);
      dated = true;
      const dayKey = d.date ?? `m:${d.month}`;
      const day = days.get(dayKey) ?? { date: d.date, month: d.date ? null : d.month, items: [], total: null };
      // Disputed when a contradiction in the ticket is about this item, e.g. it names "Akal" for "Akal Batu nakit ödeme"
      // (a name too short to tell items apart doesn't count, or every item would match)
      const name = d.label.trim().split(/\s/)[0]!.toLocaleLowerCase("tr");
      const disputed = name.length >= 3 && b.issues.some((i) => i.kind === "contradiction" && i.text.toLocaleLowerCase("tr").includes(name));
      day.items.push({ ticket_id: t.id, number: t.number, label: d.label, amount: d.amount, value: parseAmount(d.amount), kind: d.kind, official: d.official, disputed });
      days.set(dayKey, day);
    }

    // The person wrote after the AI's reading: what was expected of them is likely done; the next reading will tell
    const actedSince = !!t.last_event && READ_EVENTS.has(t.last_event.type) && t.last_event.actor_id === me && !!reading.source_at && t.last_event.created_at > reading.source_at;
    const wait = b.next.wait;
    const due = [...b.dated.map((d) => d.date), wait?.date ?? null].filter((d): d is string => !!d && d >= today && d <= addDays(today, 7)).sort()[0] ?? null;
    const item = (issue: BriefItem["issue"] = null, status_to: BriefItem["status_to"] = null): BriefItem => ({
      ticket_id: t.id,
      number: t.number,
      title: b.short_title || t.title,
      summary: b.summary,
      action: b.next.action,
      object: b.next.object,
      holder: { user_id: b.next.user_id, outsider: b.next.outsider },
      since_id: b.next.since_id,
      waiting_since: b.next.since_at ?? t.created_at,
      impact: b.impact,
      issue,
      status_to,
      done: b.next.done ?? null,
      due,
      issues: b.issues,
      quotes: b.quotes,
    });

    // Waiting on a later deadline or meeting is not being stuck; such a ticket lives in the calendar until then.
    // Payment and cheque dates don't count: processing a cheque due in March is work for today.
    const soon = addDays(today, DATE_BOUND_DAYS);
    const near = b.dated.some((d) => (d.date ? d.date >= today && d.date <= soon : d.month === today.slice(0, 7)));
    const later = b.dated.some((d) => (d.kind === "deadline" || d.kind === "meeting") && (d.date ? d.date > soon : !!d.month && d.month > today.slice(0, 7)));
    const dateBound = later && !near;

    // Waiting for a day: off every list until then. Waiting for something else to happen first: off them while the
    // ticket moves, back once it has gone quiet.
    const quietSince = t.last_event?.created_at ?? reading.source_at ?? t.created_at;
    const waiting = wait?.kind === "date" ? !!wait.date && wait.date > today : wait?.kind === "condition" && daysSince(quietSince, today) < WAIT_QUIET_DAYS;

    // A payment or cheque still to be made keeps a ticket open until it is ("Ödeme tamamlanınca talebi kapatacaksınız");
    // a cheque already handed over leaves nothing to do, whatever its due date
    const paymentsAhead = b.dated.some((d) => (d.kind === "payment" || d.kind === "cheque") && !d.settled && (d.date ?? `${d.month}-31`) >= today);

    const mine = b.next.holder === "person" && b.next.user_id === me;
    // Nothing is left for anyone but closing, so changing the status takes nothing from anyone
    const finished = (b.next.holder === "nobody" && !paymentsAhead) || b.next.action === "close";
    // Closing is the creator's call, once the other side has resolved it or only closing is left for them; the
    // assignee marks finished work resolved
    const closeTo = t.created_by === me ? "closed" : "resolved";
    const closeOut = finished && (t.created_by === me ? t.status === "resolved" || mine : t.assigned_to === me && (t.status === "open" || t.status === "in_progress"));
    // Only a point that holds up the next move, on a ticket still being worked
    const myIssue = t.status !== "resolved" ? b.issues.find((i) => i.resolver_id === me && ISSUE_KINDS.has(i.kind) && i.blocks) : undefined;

    if (actedSince || dateBound || waiting) {
      if (!dated) info++;
    } else if (mine && b.next.action !== "close") expected.push(item());
    // Finished for everyone but still in the person's list
    else if (closeOut) done.push(item(null, closeTo));
    else if (myIssue) expected.push(item({ kind: myIssue.kind, text: myIssue.text }));
    else if (b.next.holder !== "nobody" && !mine) {
      const it = item();
      const limit = b.impact === "outside_party" ? STUCK_DAYS_OUTSIDE : STUCK_DAYS;
      if (daysSince(it.waiting_since, today) >= limit) stuck.push(it);
      else if (!dated) info++;
    } else if (!dated) info++;
  }

  // Due today or soon first, then what waiting costs, then the longest wait
  expected.sort(
    (a, b) =>
      (a.due ?? "9999").localeCompare(b.due ?? "9999") || (IMPACT_RANK[a.impact ?? ""] ?? 5) - (IMPACT_RANK[b.impact ?? ""] ?? 5) || a.waiting_since.localeCompare(b.waiting_since),
  );
  stuck.sort((a, b) => a.waiting_since.localeCompare(b.waiting_since));
  done.sort((a, b) => a.waiting_since.localeCompare(b.waiting_since));

  const calendar = [...days.values()]
    .map((d) => {
      const payments = d.items.filter((i) => i.kind === "payment" && i.value !== null);
      return { ...d, total: payments.length ? payments.reduce((s, i) => s + i.value!, 0) : null };
    })
    // Dated days in order, then whole months; a month's undated items after its dated days
    .sort((a, b) => (a.date ?? `${a.month}-32`).localeCompare(b.date ?? `${b.month}-32`));

  return { expected, done, stuck, calendar, info, unread };
}
