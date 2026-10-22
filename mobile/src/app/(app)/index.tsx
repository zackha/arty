import { FlashList } from "@shopify/flash-list";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, useColorScheme } from "react-native";

import { AccountMenu } from "@/features/me/components/account-menu";
import { TicketRow } from "@/features/tickets/components/ticket-row";
import { toListRows } from "@/features/tickets/tickets.sections";
import { useTickets } from "@/features/tickets/use-tickets";
import { colors, type } from "@/lib/theme";
import { SectionHeader } from "@/ui/grouped";

export default function TicketsScreen() {
  useColorScheme();
  const router = useRouter();
  const tickets = useTickets();
  // Only a pull shows the spinner; realtime refetches stay invisible.
  const [isPulling, setIsPulling] = useState(false);

  const pullToRefresh = async () => {
    setIsPulling(true);
    await tickets.refetch();
    setIsPulling(false);
  };

  return (
    <>
      <AccountMenu />
      <FlashList
        data={tickets.data ? toListRows(tickets.data) : []}
        keyExtractor={(row) => row.key}
        getItemType={(row) => row.type}
        renderItem={({ item: row }) =>
          row.type === "header" ? (
            <SectionHeader title={row.title} />
          ) : (
            <TicketRow
              ticket={row.ticket}
              isFirst={row.isFirst}
              isLast={row.isLast}
              onPress={() => router.push({ pathname: "/ticket/[id]", params: { id: row.ticket.id } })}
            />
          )
        }
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
        refreshing={isPulling}
        onRefresh={pullToRefresh}
        ListEmptyComponent={
          tickets.isPending ? (
            <ActivityIndicator style={styles.state} />
          ) : tickets.error ? (
            <View style={styles.state}>
              <Text style={styles.stateText}>Talepler yüklenemedi.</Text>
              <Pressable onPress={() => tickets.refetch()} accessibilityRole="button">
                <Text style={styles.retry}>Tekrar dene</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={[styles.state, styles.stateText]}>Henüz talep yok.</Text>
          )
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 32 },
  state: { marginTop: 80, alignItems: "center", gap: 12 },
  stateText: { ...type.subheadline, color: colors.secondaryLabel, textAlign: "center" },
  retry: { ...type.body, color: colors.tint },
});
