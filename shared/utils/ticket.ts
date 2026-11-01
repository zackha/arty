import type { TicketPriority, TicketStatus } from "../types";

// Shared by ticket comments and chat messages
export const MAX_ATTACHMENT_SIZE = 1024 * 1024;

// Avatars, logos and thread icons, checked in the picker and again on upload
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export const MENTION_REGEX = /\[@ id="([^"]+)" label="([^"]*)"\]/g;

const PREVIEW_LENGTH = 140;

// A one-line preview of markdown: mentions as @name, escapes ("\\[") and formatting marks dropped, shortened.
export const textPreview = (markdown: string | null | undefined) => {
  const text = (markdown ?? "")
    .replace(MENTION_REGEX, "@$2")
    .replace(/\\([\\`*_{}[\]()#+\-.!>~|])/g, "$1")
    .replace(/[*_~`#>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH - 1).trimEnd()}…` : text;
};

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
