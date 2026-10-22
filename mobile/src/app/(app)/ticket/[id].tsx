import { Stack, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from "react-native";

import { TicketHeader } from "@/features/tickets/components/ticket-header";
import { TimelineEntry } from "@/features/tickets/components/timeline-entry";
import { toTimeline } from "@/features/tickets/tickets.timeline";
import { useTicket, useTickets } from "@/features/tickets/use-tickets";
import { useUsers } from "@/features/workspace/use-users";
import { ApiError } from "@/lib/api";
import { colors, type } from "@/lib/theme";
import { Group, SectionHeader } from "@/ui/grouped";
import { Markdown } from "@/ui/markdown";

export default function TicketScreen() {
  useColorScheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const ticket = useTicket(id);
  const tickets = useTickets();
  const users = useUsers();
  // The list already has the header's facts, so the header shows at once and the thread follows.
  const summary = ticket.data ?? tickets.data?.find((item) => item.id === id);

  return (
    <>
      <Stack.Screen options={{ title: summary ? `#${summary.number}` : "" }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.content}>
        {summary && <TicketHeader ticket={summary} users={users.data} />}

        {ticket.data ? (
          <>
            <SectionHeader title="AÇIKLAMA" />
            <Group>
              <View style={styles.description}>
                <Markdown value={ticket.data.description} />
              </View>
            </Group>
            <SectionHeader title="ETKİNLİK" />
            {toTimeline(ticket.data).map((item) => (
              <TimelineEntry key={item.id} item={item} author={users.data?.get(item.actorId)} />
            ))}
          </>
        ) : ticket.error ? (
          <View style={styles.state}>
            <Text style={styles.stateText}>{ticket.error instanceof ApiError && ticket.error.status === 404 ? "Bu talep artık yok." : "Talep yüklenemedi."}</Text>
            <Pressable onPress={() => ticket.refetch()} accessibilityRole="button">
              <Text style={styles.retry}>Tekrar dene</Text>
            </Pressable>
          </View>
        ) : (
          <ActivityIndicator style={styles.state} />
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 40 },
  description: { padding: 16 },
  state: { marginTop: 40, alignItems: "center", gap: 12 },
  stateText: { ...type.subheadline, color: colors.secondaryLabel },
  retry: { ...type.body, color: colors.tint },
});
