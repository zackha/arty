import type { TicketStatus } from "@shared/types";

import type { TicketDetail } from "./tickets.types";

export type TimelineItem =
  | { kind: "comment"; id: string; actorId: string; at: string; edited: boolean; body: string }
  | { kind: "status"; id: string; actorId: string; at: string; status: TicketStatus; byArty: boolean };

// Comments and status changes in the order they happened. Other events (title edits and the like) stay on the web for now.
export function toTimeline(ticket: TicketDetail): TimelineItem[] {
  const comments = ticket.comments.map((comment): TimelineItem => ({
    kind: "comment",
    id: comment.id,
    actorId: comment.actor_id,
    at: comment.created_at,
    edited: Boolean(comment.updated_at),
    body: comment.data.message,
  }));
  const statusChanges = ticket.events
    .filter((event) => event.type === "status_changed")
    .map((event): TimelineItem => ({
      kind: "status",
      id: event.id,
      actorId: event.actor_id,
      at: event.created_at,
      status: event.data.to as TicketStatus,
      byArty: Boolean(event.data.ai),
    }));
  return [...comments, ...statusChanges].sort((a, b) => a.at.localeCompare(b.at));
}
