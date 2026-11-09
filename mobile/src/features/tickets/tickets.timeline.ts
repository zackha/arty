import type { TicketStatus, TicketView } from "@shared/types";
import { seenBy } from "@shared/utils/ticket";

import type { TicketDetail } from "./tickets.types";

export type TimelineItem =
  | { kind: "comment"; id: string; actorId: string; at: string; edited: boolean; body: string; seen: TicketView[] }
  | { kind: "status"; id: string; actorId: string; at: string; status: TicketStatus; byArty: boolean };

// Who has seen the ticket itself: its creator and I aside, everyone who opened it since.
export const seenDescription = (ticket: TicketDetail, myId: string | undefined) => seenBy(ticket.views, ticket.created_at, [ticket.created_by, myId]);

// Comments, each with who has seen it besides me, and status changes, in the order they happened.
// Other events (title edits and the like) stay on the web for now.
export function toTimeline(ticket: TicketDetail, myId: string | undefined): TimelineItem[] {
  const comments = ticket.comments.map((comment): TimelineItem => ({
    kind: "comment",
    id: comment.id,
    actorId: comment.actor_id,
    at: comment.created_at,
    edited: Boolean(comment.updated_at),
    body: comment.data.message,
    seen: seenBy(ticket.views, comment.created_at, [comment.actor_id, myId]),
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
