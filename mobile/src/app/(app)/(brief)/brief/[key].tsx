import { briefCalendarRows } from "@shared/utils/brief";
import { useLocalSearchParams, useRouter } from "expo-router";

import { BriefSheet, DayDetail, DoneDetail, EntryDetail } from "@/features/brief/components/brief-sheet";
import { useBrief } from "@/features/brief/use-brief";
import { useMarkTicketViewed } from "@/features/tickets/use-tickets";

// Why a brief row is there, in a sheet over the brief. key is a ticket's id, "done" for the finished tickets, or a
// calendar row's key.
export default function BriefDetailSheet() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const router = useRouter();
  const brief = useBrief();
  const markViewed = useMarkTicketViewed();
  const data = brief.data?.enabled ? brief.data : undefined;
  if (!data) return null;

  // The ticket opens in this tab, under the brief, once the sheet is down; opening it marks it read, as from the list.
  const openTicket = (id: string) => {
    markViewed(id);
    router.back();
    router.push({ pathname: "/ticket/[id]", params: { id } });
  };

  const expected = data.expected.find((entry) => entry.ticket_id === key);
  const stuck = data.stuck.find((entry) => entry.ticket_id === key);
  const entry = expected ?? stuck;
  const day = briefCalendarRows(data.calendar).find((row) => row.key === key);

  return (
    <BriefSheet onClose={() => router.back()}>
      {entry ? (
        <EntryDetail entry={entry} today={data.today} stuck={!!stuck} onOpen={() => openTicket(entry.ticket_id)} />
      ) : key === "done" ? (
        <DoneDetail brief={data} onOpen={openTicket} />
      ) : day ? (
        <DayDetail day={day} today={data.today} onOpen={openTicket} />
      ) : null}
    </BriefSheet>
  );
}
