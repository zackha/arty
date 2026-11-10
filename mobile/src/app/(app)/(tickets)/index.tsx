import { FlashList } from "@shopify/flash-list";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, View, useColorScheme } from "react-native";

import { AccountButton } from "@/features/me/components/account-button";
import { useMe } from "@/features/me/use-me";
import { TicketRow } from "@/features/tickets/components/ticket-row";
import { activityPreview, isUnread } from "@/features/tickets/ticket-activity";
import { toListRows } from "@/features/tickets/tickets.sections";
import { useMarkTicketViewed, useTickets } from "@/features/tickets/use-tickets";
import { useUsers } from "@/features/workspace/use-users";
import { ContentUnavailable } from "@/ui/content-unavailable";
import { SectionHeader } from "@/ui/grouped";

export default function TicketsScreen() {
  useColorScheme();
  const router = useRouter();
  const tickets = useTickets();
  const { data: me } = useMe();
  const users = useUsers();
  const markViewed = useMarkTicketViewed();
  // Only a pull shows the spinner; realtime refetches stay invisible.
  const [isPulling, setIsPulling] = useState(false);

  const pullToRefresh = async () => {
    setIsPulling(true);
    await tickets.refetch();
    setIsPulling(false);
  };

  const rows = tickets.data ? toListRows(tickets.data) : [];

  const open = (id: string) => {
    markViewed(id);
    router.push({ pathname: "/ticket/[id]", params: { id } });
  };

  // Without tickets to list, the loading, failed or empty state stands alone in the middle of the screen, as in
  // Apple's apps, with no title above it. The large title stays enabled and only its text goes: turned on only once
  // the list arrived, it would show collapsed until the first scroll.
  const state =
    rows.length > 0 ? null : tickets.isPending ? (
      <ActivityIndicator />
    ) : tickets.error ? (
      <ContentUnavailable
        symbol={{ ios: "exclamationmark.triangle", android: "warning" }}
        title="Talepler Yüklenemedi"
        description="Bağlantını kontrol edip tekrar dene."
        action={{ label: "Tekrar Dene", onPress: () => tickets.refetch() }}
      />
    ) : (
      <ContentUnavailable symbol={{ ios: "tray", android: "inbox" }} title="Talep Yok" description="Gelen talepler burada görünecek." />
    );

  return (
    <>
      <Stack.Screen options={{ title: state ? "" : "Talepler" }} />
      <AccountButton />
      {state ? (
        <View style={styles.state}>{state}</View>
      ) : (
        <FlashList
          data={rows}
          keyExtractor={(row) => row.key}
          getItemType={(row) => row.type}
          // Rows also read who is signed in and the people's names, which can arrive after the tickets.
          extraData={{ me, users: users.data }}
          renderItem={({ item: row }) =>
            row.type === "header" ? (
              <SectionHeader title={row.title} />
            ) : (
              <TicketRow
                ticket={row.ticket}
                preview={activityPreview(row.ticket, users.data)}
                isUnread={me ? isUnread(row.ticket, me.auth_user_id) : false}
                isFirst={row.isFirst}
                isLast={row.isLast}
                onPress={() => open(row.ticket.id)}
              />
            )
          }
          contentInsetAdjustmentBehavior="automatic"
          refreshing={isPulling}
          onRefresh={pullToRefresh}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  state: { flex: 1, justifyContent: "center", alignItems: "center" },
});
