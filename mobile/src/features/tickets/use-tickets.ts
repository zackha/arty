import { useQuery, useQueryClient } from "@tanstack/react-query";

import { getTicket, listTickets } from "./tickets.api";
import { ticketKeys } from "./tickets.keys";
import type { TicketListItem } from "./tickets.types";

export const useTickets = () => useQuery({ queryKey: ticketKeys.list(), queryFn: listTickets });

// Opening a ticket records the view on the server (get_ticket); this clears its unread dot in the list right away.
export function useMarkTicketViewed() {
  const queryClient = useQueryClient();
  return (id: string) =>
    queryClient.setQueryData<TicketListItem[]>(ticketKeys.list(), (tickets) =>
      tickets?.map((ticket) => (ticket.id === id ? { ...ticket, my_viewed_at: new Date().toISOString() } : ticket)),
    );
}

// One ticket's row from the cached list, without fetching. Opening a ticket must not refetch the list: that request
// races the server recording the visit and could bring back the old view time, and with it the unread dot.
export const useListedTicket = (id: string) =>
  useQuery({ queryKey: ticketKeys.list(), queryFn: listTickets, enabled: false, select: (tickets) => tickets.find((ticket) => ticket.id === id) });

export const useTicket = (id: string) => useQuery({ queryKey: ticketKeys.detail(id), queryFn: () => getTicket(id) });
