import { apiGet } from "@/lib/api";

import type { TicketDetail, TicketListItem } from "./tickets.types";

export const listTickets = () => apiGet<{ tickets: TicketListItem[] }>("/api/tickets").then((body) => body.tickets);

export const getTicket = (id: string) => apiGet<{ ticket: TicketDetail }>(`/api/tickets/${id}`).then((body) => body.ticket);
