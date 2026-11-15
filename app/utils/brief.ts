// The web app's daily brief (components/brief, composables/useDailyBrief.ts): the pane's greeting and its one-tap
// actions; the formatting both apps share is in shared/utils/brief.ts, the types in shared/types.
export type BriefSection = "expected" | "done" | "stuck";

// What a button does: post a comment, set the status, or just open the ticket
export type BriefButton = { label: string; primary?: boolean; done: string; body?: string; status?: TicketStatus; open?: boolean };

// The pane's hello, by the hour it's opened at
export const briefGreeting = (hour: number) => (hour < 5 ? "İyi geceler" : hour < 12 ? "Günaydın" : hour < 18 ? "Merhaba" : hour < 22 ? "İyi akşamlar" : "İyi geceler");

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
  // Work carried out is reported in the words the AI found for it (checked in server/lib/ticket-brief.ts)
  if (!item.issue && item.done) return [{ label: item.done.label, primary: true, body: item.done.note, done: `${item.done.label} olarak yazıldı` }];
  // Answers, decisions and anything else that needs the person's own words happen in the ticket
  return [{ label: "Yanıtla", primary: true, open: true, done: "" }];
}

// What a button will do, shown before it is pressed. Who hears about it follows the ticket's own rules (server/lib/notify.ts),
// so it isn't listed by name.
export function briefEffect(button: BriefButton) {
  const who = " Talebi takip edenlere bildirim gider.";
  if (button.body) return `Talebe “${button.body.replace(MENTION_REGEX, "@$2")}” yazılır.${who}`;
  if (button.status) return `Talep ${TICKET_STATUS_LABELS[button.status]} yapılır.${who}`;
  return "";
}
