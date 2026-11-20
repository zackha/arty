import type { ReactionKey, TicketPriority, TicketStatus, TicketView } from "../types";

// Shared by ticket comments and chat messages
export const MAX_ATTACHMENT_SIZE = 1024 * 1024;
// How long a signed link to a stored file works, in seconds
export const SIGNED_URL_TTL = 24 * 60 * 60;

// Avatars, logos and thread icons, checked in the picker and again on upload. No GIF: the picker redraws each image
// as a small still (app/utils/image.ts), which would freeze an animation.
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const MENTION_REGEX = /\[@ id="([^"]+)" label="([^"]*)"\]/g;

// A markdown image, which a preview shows by its description, or as "Görsel" when pasted without one. Its closing
// parenthesis may be missing: a list preview is the first 100 characters, which can end inside a long address.
export const IMAGE_REGEX = /!\[([^\]]*)\]\([^)]*\)?/g;
export const imageText = (_: string, alt: string) => alt || "Görsel";

const PREVIEW_LENGTH = 140;

// A one-line preview of markdown: mentions as @name, images by their description, escapes ("\\[") and formatting marks
// dropped, shortened.
export const textPreview = (markdown: string | null | undefined) => {
  const text = (markdown ?? "")
    .replace(MENTION_REGEX, "@$2")
    .replace(IMAGE_REGEX, imageText)
    .replace(/\\([\\`*_{}[\]()#+\-.!>~|])/g, "$1")
    .replace(/[*_~`#>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH - 1).trimEnd()}…` : text;
};

// list_tickets' sort_group for closed tickets, the one group the web list pages in
export const TICKET_CLOSED_GROUP = 8;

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

// Who has seen a ticket item: each person's latest visit is kept, so anyone who opened the ticket since the item
// appeared has seen it. Its author and the person looking are left out.
export const seenBy = (views: TicketView[], since: string, excluded: (string | undefined)[]) => views.filter((view) => view.viewed_at >= since && !excluded.includes(view.user_id));

// The reactions a ticket's description or comment, or a chat message, can get, in the picker's order. The database
// keeps the key (ticket_reactions_reaction_check and set_chat_reaction list the same ones).
export const REACTIONS: Record<ReactionKey, string> = {
  thumbs_up: "👍",
  heart: "❤️",
  smile: "😄",
  party: "🎉",
  eyes: "👀",
  pray: "🙏",
};
