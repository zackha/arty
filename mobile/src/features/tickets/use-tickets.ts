import { useQuery } from "@tanstack/react-query";

import { getTicket, listTickets } from "./tickets.api";
import { ticketKeys } from "./tickets.keys";

export const useTickets = () => useQuery({ queryKey: ticketKeys.list(), queryFn: listTickets });

export const useTicket = (id: string) => useQuery({ queryKey: ticketKeys.detail(id), queryFn: () => getTicket(id) });
