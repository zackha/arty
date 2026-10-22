import { Stack, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, ScrollView, StyleSheet, View, useColorScheme } from "react-native";

import { TicketHeader } from "@/features/tickets/components/ticket-header";
import { TimelineEntry } from "@/features/tickets/components/timeline-entry";
import { toTimeline } from "@/features/tickets/tickets.timeline";
import { useListedTicket, useTicket } from "@/features/tickets/use-tickets";
import { useUsers } from "@/features/workspace/use-users";
import { ApiError } from "@/lib/api";
import { ContentUnavailable } from "@/ui/content-unavailable";
import { Group, SectionHeader } from "@/ui/grouped";
import { Markdown } from "@/ui/markdown";

export default function TicketScreen() {
  useColorScheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const ticket = useTicket(id);
  const listed = useListedTicket(id);
  const users = useUsers();
  // The list already has the header's facts, so the header shows at once and the thread follows.
  const summary = ticket.data ?? listed.data;
  const timeline = ticket.data ? toTimeline(ticket.data) : [];

  return (
    <>
      <Stack.Screen options={{ title: summary ? `#${summary.number}` : "" }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic">
        {summary && <TicketHeader ticket={summary} users={users.data} />}

        {ticket.data ? (
          <>
            <SectionHeader title="AÇIKLAMA" />
            <Group>
              <View style={styles.description}>
                <Markdown value={ticket.data.description} />
              </View>
            </Group>
            {timeline.length > 0 && <SectionHeader title="ETKİNLİK" />}
            {timeline.map((item) => (
              <TimelineEntry key={item.id} item={item} author={users.data?.get(item.actorId)} />
            ))}
          </>
        ) : ticket.error instanceof ApiError && ticket.error.status === 404 ? (
          <ContentUnavailable
            symbol={{ ios: "xmark.bin", android: "delete" }}
            title="Talep Bulunamadı"
            description="Silinmiş ya da artık senin erişimine kapalı olabilir."
            style={styles.state}
          />
        ) : ticket.error ? (
          <ContentUnavailable
            symbol={{ ios: "exclamationmark.triangle", android: "warning" }}
            title="Talep Yüklenemedi"
            description="Bağlantını kontrol edip tekrar dene."
            action={{ label: "Tekrar Dene", onPress: () => ticket.refetch() }}
            style={styles.state}
          />
        ) : (
          <ActivityIndicator style={styles.state} />
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  description: { padding: 16 },
  state: { marginTop: 40 },
});
