import type { TicketListItem } from "./tickets.types";

// The web sidebar's groups. The API already sorts tickets by group, so a new group starts a new section.
// Written in capitals because a style-level uppercase transform gets the Turkish "i" wrong.
const GROUP_TITLES: Record<number, string> = {
  1: "ONAY BEKLİYOR",
  2: "İŞLEM BEKLİYOR",
  3: "BAHSEDİLDİĞİN",
  4: "ÜZERİNDE ÇALIŞTIKLARIN",
  5: "TALEPLERİN",
  6: "TAMAMLADIKLARIN",
  7: "EKİBİN",
  8: "KAPALI",
};

export type TicketListRow =
  | { type: "header"; key: string; title: string }
  | { type: "ticket"; key: string; ticket: TicketListItem; isFirst: boolean; isLast: boolean };

// Flattens the tickets into section headers and rows, marking each section's first and last row for the grouped look.
export function toListRows(tickets: TicketListItem[]): TicketListRow[] {
  return tickets.flatMap((ticket, index) => {
    const previous = tickets[index - 1];
    const next = tickets[index + 1];
    const isFirst = previous?.sort_group !== ticket.sort_group;
    const row: TicketListRow = { type: "ticket", key: ticket.id, ticket, isFirst, isLast: next?.sort_group !== ticket.sort_group };
    return isFirst ? [{ type: "header", key: `group-${ticket.sort_group}`, title: GROUP_TITLES[ticket.sort_group] ?? "" }, row] : [row];
  });
}
