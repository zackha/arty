// Formatting and one-tap actions for the daily brief (components/brief, composables/useDailyBrief.ts).
import type { InternalApi } from "nitropack/types";

export type DailyBriefData = Extract<InternalApi["/api/brief"]["get"], { enabled: true }>;
export type DailyBriefItem = DailyBriefData["expected"][number];
export type DailyBriefDay = DailyBriefData["calendar"][number];
export type BriefSection = "expected" | "done" | "stuck";

// What a button does: post a comment, set the status, or just open the ticket
export type BriefButton = { label: string; primary?: boolean; done: string; body?: string; status?: TicketStatus; open?: boolean };

const MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const DAY = 86_400_000;

// The client's own calendar date, which /api/brief counts "today" from
export const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Whole calendar days from a timestamp's date to today (the same count server/lib/brief.ts uses)
export const briefDays = (at: string, today: string) => Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${at.slice(0, 10)}T00:00:00Z`)) / DAY);

// How long something has waited: "Yeni", "Dün", "3 gün", "7 hafta", "2,5 ay" ("Bugün" is kept for what is due today)
export function briefDuration(days: number) {
  if (days <= 0) return "Yeni";
  if (days === 1) return "Dün";
  if (days < 7) return `${days} gün`;
  if (days < 56) return `${Math.floor(days / 7)} hafta`;
  return `${String(Math.round(days / 15) / 2).replace(".", ",")} ay`;
}

export const briefHeaderDate = (today: string) => {
  const d = new Date(`${today}T12:00:00`);
  return `${d.toLocaleDateString("tr-TR", { weekday: "long" })}, ${d.getDate()} ${d.toLocaleDateString("tr-TR", { month: "long" })}`;
};

export const briefMonth = (date: string) => MONTHS[Number(date.slice(5, 7)) - 1] ?? "";

export const briefMoney = (value: number) => `${value.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} TL`;

// Comments the buttons post, written as people in Arty write them
const DONE_ACTIONS: Record<string, { label: string; body: string; done: string }> = {
  pay: { label: "Ödendi", body: "Ödeme yapılmıştır.", done: "Ödendi olarak yazıldı" },
  plan: { label: "Planlandı", body: "Planlamaya alınmıştır.", done: "Planlandı olarak yazıldı" },
  process: { label: "İşlendi", body: "İşlem yapılmıştır.", done: "İşlendi olarak yazıldı" },
  apply: { label: "Uygulandı", body: "Uygulanmıştır.", done: "Uygulandı olarak yazıldı" },
  deliver: { label: "Gönderildi", body: "Gönderilmiştir.", done: "Gönderildi olarak yazıldı" },
};

export function briefButtons(section: BriefSection, item: DailyBriefItem, nameOf: (id: string) => string): BriefButton[] {
  if (section === "done") return [{ label: "Kapat", status: item.status_to ?? "closed", done: "Talep kapatıldı" }];
  if (section === "stuck") {
    const id = item.holder.user_id;
    if (!id) return [{ label: "Talebi aç", open: true, done: "" }];
    return [{ label: "Hatırlat", body: `[@ id="${id}" label="${nameOf(id)}"] Merhaba, bu konuda son durum nedir?`, done: "Hatırlatıldı" }];
  }
  if (!item.issue && item.action === "approve")
    return [
      { label: "Onayla", primary: true, body: "Onaylıyorum.", done: "Onaylandı" },
      { label: "Reddet", body: "Şimdilik uygun değil.", done: "Reddedildi" },
    ];
  const done = !item.issue && item.action ? DONE_ACTIONS[item.action] : undefined;
  if (done) return [{ ...done, primary: true }];
  // Answers, decisions and anything that needs the person's own words happen in the ticket
  return [{ label: "Yanıtla", primary: true, open: true, done: "" }];
}

// What a button will do and who hears about it, shown before it is pressed
export function briefEffect(button: BriefButton, notified: string[]) {
  const who = notified.length ? ` Bildirim: ${notified.join(", ")}.` : "";
  if (button.body) return `Talebe “${button.body.replace(MENTION_REGEX, "@$2")}” yazılır.${who}`;
  if (button.status) return `Talep ${TICKET_STATUS_LABELS[button.status]} yapılır.${who}`;
  return "";
}

// A calendar row: a day's payments together, or one other dated item (a deadline, a meeting, a cheque)
export type BriefCalendarRow = { key: string; date: string | null; month: string | null; items: DailyBriefDay["items"]; total: number | null; payments: boolean };

export const briefCalendarRows = (days: DailyBriefDay[]): BriefCalendarRow[] =>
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
