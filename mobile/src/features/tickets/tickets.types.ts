import type { Database } from "@shared/types/database.types";
import type { TicketPriority, TicketStatus } from "@shared/types";

type ListRow = Database["public"]["Functions"]["list_tickets"]["Returns"][number];
type DetailRow = Database["public"]["Functions"]["get_ticket"]["Returns"][number];

export type TicketPerson = { auth_user_id: string; first_name: string; last_name: string; avatar_path: string | null };

// list_tickets types people as JSON and enums as text; this narrows them to what the API sends.
export type TicketListItem = Omit<ListRow, "status" | "priority" | "created_by_user" | "assigned_to_user" | "last_event"> & {
  status: TicketStatus;
  priority: TicketPriority;
  created_by_user: TicketPerson | null;
  assigned_to_user: TicketPerson | null;
};

export type TicketComment = { id: string; actor_id: string; created_at: string; updated_at: string | null; data: { message: string } };

export type TicketEvent = { id: string; type: string; actor_id: string; created_at: string; data: { to?: unknown } };

// get_ticket's JSON columns narrowed the same way. Attachments are left out until the app shows them.
export type TicketDetail = Omit<DetailRow, "status" | "priority" | "comments" | "events" | "attachments" | "comment_attachments" | "views"> & {
  status: TicketStatus;
  priority: TicketPriority;
  comments: TicketComment[];
  events: TicketEvent[];
};

// What the list already knows, so the detail header can show before the full ticket arrives.
export type TicketSummary = Pick<TicketDetail, "id" | "number" | "title" | "status" | "priority" | "created_by" | "assigned_to" | "created_at">;
