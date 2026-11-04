import type { TicketPriority, TicketStatus, WorkspaceUser } from "@shared/types";
import { IMAGE_REGEX, imageText, MENTION_REGEX } from "@shared/utils/ticket";

import { personName } from "@/features/workspace/workspace.api";

import { TICKET_PRIORITY, TICKET_STATUS } from "./ticket-meta";
import type { TicketListItem } from "./tickets.types";

// As on the web: unread when someone else's ticket was never opened, or someone else acted on it since the last visit.
export function isUnread(ticket: TicketListItem, myId: string) {
  const viewedAt = ticket.my_viewed_at;
  if (!viewedAt && ticket.created_by !== myId) return true;
  const event = ticket.last_event;
  if (!event || event.actor_id === myId) return false;
  return !viewedAt || new Date(event.created_at) > new Date(viewedAt);
}

// Markdown as one line of plain text, mentions as @name, images and links as their text.
const plainText = (markdown: string) =>
  markdown
    .replace(MENTION_REGEX, "@$2")
    .replace(IMAGE_REGEX, imageText)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_~`#>]/g, "")
    .replace(/\s+/g, " ")
    .trim();

// The latest activity in one line, worded as the web's sidebar words it; the description until anything happens.
export function activityPreview(ticket: TicketListItem, users: Map<string, WorkspaceUser> | undefined) {
  const event = ticket.last_event;
  if (!event) return plainText(ticket.description);

  const actor = users?.get(event.actor_id)?.first_name ?? "";
  const to = event.payload?.to ?? "";
  switch (event.type) {
    case "comment": {
      const text = plainText(event.preview ?? "");
      return actor ? `${actor}: ${text}` : text;
    }
    case "status_changed":
      return `${event.payload?.ai ? "Arty" : actor} durumu ${TICKET_STATUS[to as TicketStatus]?.label ?? to} olarak güncelledi`;
    case "priority_changed":
      return `${actor} önceliği ${TICKET_PRIORITY[to as TicketPriority]?.label ?? to} olarak güncelledi`;
    case "assignee_changed": {
      const assignee = personName(users?.get(to));
      return assignee ? `${actor} sorumluyu ${assignee} olarak güncelledi` : `${actor} sorumluyu güncelledi`;
    }
    case "comment_updated":
      return `${actor} bir yorumu düzenledi`;
    default:
      return `${actor} talebi güncelledi`;
  }
}
