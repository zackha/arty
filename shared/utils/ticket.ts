import type { TicketPriority, TicketStatus } from "../types";

// Shared by ticket comments and chat messages
export const MAX_ATTACHMENT_SIZE = 1024 * 1024;

// Avatars, logos and thread icons, checked in the picker and again on upload
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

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
