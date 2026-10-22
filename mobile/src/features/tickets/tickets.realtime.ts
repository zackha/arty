import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { supabase } from "@/lib/supabase";

import { ticketKeys } from "./tickets.keys";
import type { TicketListItem } from "./tickets.types";

// Keeps ticket queries current with the same database events the web listens to.
// Screens only read the cache; refetches run for queries on screen, the rest refresh when opened.
export function useTicketsRealtime(orgId: string | undefined) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!orgId) return;
    const filter = `org_id=eq.${orgId}`;
    const refreshList = () => queryClient.invalidateQueries({ queryKey: ticketKeys.list() });
    const refreshTicket = (id: string) => {
      void refreshList();
      void queryClient.invalidateQueries({ queryKey: ticketKeys.detail(id) });
    };

    const channel = supabase
      .channel(`tickets:${orgId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "tickets", filter }, () => void refreshList())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "tickets", filter }, ({ new: changed }) => {
        // Shown at once from the event; the refetch then brings what the row lacks (sorting, people).
        queryClient.setQueryData<TicketListItem[]>(ticketKeys.list(), (tickets) =>
          tickets?.map((ticket) =>
            ticket.id === changed.id ? { ...ticket, title: changed.title, status: changed.status, priority: changed.priority, updated_at: changed.updated_at } : ticket,
          ),
        );
        refreshTicket(changed.id);
      })
      // Delete events can't be filtered and carry only the id; ids from other organizations simply match nothing.
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "tickets" }, ({ old: deleted }) => {
        queryClient.setQueryData<TicketListItem[]>(ticketKeys.list(), (tickets) => tickets?.filter((ticket) => ticket.id !== deleted.id));
        queryClient.removeQueries({ queryKey: ticketKeys.detail(deleted.id) });
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "ticket_events", filter }, ({ new: event }) => refreshTicket(event.ticket_id))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "ticket_comments", filter }, ({ new: comment }) => refreshTicket(comment.ticket_id))
      // On the first join and every rejoin (after the app was in the background or offline), catch up on what was missed.
      // A load already under way (the first one, at launch) is kept rather than cancelled and started over.
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void queryClient.invalidateQueries({ queryKey: ticketKeys.all }, { cancelRefetch: false });
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [orgId, queryClient]);
}
