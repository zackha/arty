import type { TicketPriority, TicketStatus } from "../types";

export const MAX_TICKET_ATTACHMENT_SIZE = 1024 * 1024;

export const MENTION_REGEX = /\[@ id="([^"]+)" label="([^"]*)"\]/g;

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  open: "Açık",
  in_progress: "İşleniyor",
  resolved: "Tamamlandı",
  closed: "Kapalı",
};

export const TICKET_PRIORITY_LABELS: Record<TicketPriority, string> = {
  low: "Düşük",
  medium: "Normal",
  high: "Yüksek",
  urgent: "Acil",
};
