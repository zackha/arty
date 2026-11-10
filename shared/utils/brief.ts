import type { BriefDay, BriefItem, DailyBriefItem } from "../types";

// Everyone is in Turkey for now, which is UTC+3 all year: the time there, read through the UTC getters, for the
// brief's server tasks (the app counts from the person's own clock)
export const turkeyNow = () => new Date(Date.now() + 3 * 3_600_000);

// Whole calendar days from a timestamp's date to today, as "3 gün" reads; the daily brief counts every wait with it,
// on the server (server/lib/brief.ts) and in the app (components/brief)
export const daysSince = (at: string, today: string) => Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${at.slice(0, 10)}T00:00:00Z`)) / 86_400_000);

// How long something has waited: "Yeni", "Dün", "3 gün", "7 hafta", "2,5 ay" ("Bugün" is kept for what is due today)
function briefDuration(days: number) {
  if (days <= 0) return "Yeni";
  if (days === 1) return "Dün";
  if (days < 7) return `${days} gün`;
  if (days < 56) return `${Math.floor(days / 7)} hafta`;
  return `${String(Math.round(days / 15) / 2).replace(".", ",")} ay`;
}

// How long an item has waited, as every surface shows it (web, mobile, the morning email): "Bugün" when something is
// due today, otherwise the wait; late when it is due today or has waited two weeks or more
export function briefWait(item: Pick<BriefItem, "due" | "waiting_since">, today: string) {
  const days = daysSince(item.waiting_since, today);
  return item.due === today ? { text: "Bugün", late: true } : { text: briefDuration(days), late: days >= 14 };
}

// Who has a ticket's next move: someone in the organization, or someone outside it
export const briefHolder = (item: Pick<BriefItem, "holder">, nameOf: (id: string) => string) => (item.holder.user_id ? nameOf(item.holder.user_id) : item.holder.outsider);

// The line under a brief row: for stuck work, who has it; otherwise the problem the person can settle, or who keeps
// them waiting (whoever passed the move to them)
export const briefItemSub = (item: DailyBriefItem, stuck: boolean, nameOf: (id: string) => string) =>
  (stuck ? briefHolder(item, nameOf) : (item.issue?.text ?? (item.since_by && nameOf(item.since_by)))) || undefined;

// The client's own calendar date, which /api/brief counts "today" from (web and mobile)
export const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

export const briefMonth = (date: string) => MONTHS[Number(date.slice(5, 7)) - 1] ?? "";

export const briefMoney = (value: number) => `${value.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} TL`;

// A calendar row: a day's payments together, or one other dated item (a deadline, a meeting, a cheque)
export type BriefCalendarRow = { key: string; date: string | null; month: string | null; items: BriefDay["items"]; total: number | null; payments: boolean };

export const briefCalendarRows = (days: BriefDay[]): BriefCalendarRow[] =>
  days.flatMap((d) => {
    const at = d.date ?? d.month;
    const payments = d.items.filter((i) => i.kind === "payment");
    return [
      ...(payments.length ? [{ key: `${at}:payments`, date: d.date, month: d.month, items: payments, total: d.total, payments: true }] : []),
      ...d.items
        .filter((i) => i.kind !== "payment")
        .map((i) => ({ key: `${at}:${i.ticket_id}:${i.label}`, date: d.date, month: d.month, items: [i], total: i.value, payments: false })),
    ];
  });

const DATE_KINDS: Record<string, string> = { deadline: "Son tarih", meeting: "Toplantı", cheque: "Çek", other: "Tarih" };
// "Akal Batu nakit ödeme" → "Akal Batu": the name at the start of a label
const labelName = (label: string) => label.match(/^(\p{Lu}\S*\s?)+/u)?.[0].trim() || label;

// A calendar row's title and the line under it: a day's payments as "Kasadan çıkacak", how many and which are unsure;
// any other dated item under its own name, with its kind and ticket
export const briefCalendarTitle = (row: BriefCalendarRow) => (row.payments ? "Kasadan çıkacak" : row.items[0]!.label);

export function briefCalendarSub(row: BriefCalendarRow) {
  const [first] = row.items;
  if (!row.payments) return `${DATE_KINDS[first!.kind] ?? "Tarih"} · #${first!.number}`;
  const disputed = row.items.filter((i) => i.disputed);
  const unsure = disputed.length === 1 ? `${labelName(disputed[0]!.label)} belirsiz` : disputed.length ? `${disputed.length} belirsiz` : "";
  return [`${row.items.length} ödeme`, unsure].filter(Boolean).join(" · ");
}
