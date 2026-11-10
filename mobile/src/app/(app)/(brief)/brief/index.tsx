import type { DailyBriefItem } from "@shared/types";
import { briefCalendarRows, briefCalendarSub, briefCalendarTitle, briefItemSub, briefMoney, briefWait } from "@shared/utils/brief";
import { personName } from "@shared/utils/person";
import { Stack, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View, useColorScheme } from "react-native";

import { BriefRow } from "@/features/brief/components/brief-row";
import { DateTile } from "@/features/brief/components/date-tile";
import { useBrief } from "@/features/brief/use-brief";
import { AccountButton } from "@/features/me/components/account-button";
import { useUsers } from "@/features/workspace/use-users";
import { colors, type } from "@/lib/theme";
import { ContentUnavailable } from "@/ui/content-unavailable";
import { Group, SectionHeader } from "@/ui/grouped";

// The daily brief, read-only: what is expected of the person, what is stuck elsewhere, the dates ahead. A row opens a
// sheet that says why it is there (brief/[key]); the rules and the order come from the server, as on the web.
export default function BriefScreen() {
  useColorScheme();
  const router = useRouter();
  const brief = useBrief();
  const users = useUsers();
  // Only a pull shows the spinner; refreshes on coming back stay invisible.
  const [isPulling, setIsPulling] = useState(false);

  const pullToRefresh = async () => {
    setIsPulling(true);
    await brief.refetch();
    setIsPulling(false);
  };

  const data = brief.data?.enabled ? brief.data : undefined;
  const nameOf = (id: string) => personName(users.data?.get(id));
  const open = (key: string) => router.push({ pathname: "/brief/[key]", params: { key } });

  // Without a brief to show, the loading or failed state stands alone in the middle, with no title above it, as on
  // the ticket list.
  if (!data)
    return (
      <View style={styles.state}>
        <Stack.Screen options={{ title: "" }} />
        <AccountButton />
        {brief.error ? (
          <ContentUnavailable
            symbol={{ ios: "exclamationmark.triangle", android: "warning" }}
            title="Özet Yüklenemedi"
            description="Bağlantını kontrol edip tekrar dene."
            action={{ label: "Tekrar Dene", onPress: () => brief.refetch() }}
          />
        ) : (
          <ActivityIndicator />
        )}
      </View>
    );

  const calendar = briefCalendarRows(data.calendar);

  const row = (item: DailyBriefItem, index: number, stuck: boolean) => {
    const wait = briefWait(item, data.today);
    return (
      <BriefRow
        key={item.ticket_id}
        title={item.title}
        subtitle={briefItemSub(item, stuck, nameOf)}
        warning={!stuck && !!item.issue}
        detail={wait.text}
        detailColor={wait.late ? colors.red : undefined}
        isFirst={index === 0}
        onPress={() => open(item.ticket_id)}
      />
    );
  };

  return (
    <>
      <Stack.Screen options={{ title: "Özet" }} />
      <AccountButton />
      <ScrollView contentInsetAdjustmentBehavior="automatic" refreshControl={<RefreshControl refreshing={isPulling} onRefresh={pullToRefresh} />}>
        <SectionHeader title="SİZDEN BEKLENİYOR" />
        <Group>
          {data.expected.length > 0 ? (
            data.expected.map((item, index) => row(item, index, false))
          ) : (
            <View style={styles.allDone}>
              <SymbolView name={{ ios: "checkmark.circle.fill", android: "check_circle" }} tintColor={colors.green} size={28} />
              <View style={styles.allDoneText}>
                <Text style={styles.allDoneTitle}>Hepsi tamam</Text>
                <Text style={styles.allDoneNote}>Yeni bir iş gelince burada görünür.</Text>
              </View>
            </View>
          )}
          {data.done.length > 0 && (
            <BriefRow
              title="Bitmiş ama sizde görünen işler"
              subtitle={data.done.map((item) => item.title).join(", ")}
              detail={`${data.done.length} iş`}
              isFirst={false}
              onPress={() => open("done")}
            />
          )}
        </Group>

        {data.stuck.length > 0 && (
          <>
            <SectionHeader title="TAKILAN İŞLER" />
            <Group>{data.stuck.map((item, index) => row(item, index, true))}</Group>
          </>
        )}

        {calendar.length > 0 && (
          <>
            <SectionHeader title="TAKVİM" />
            <Group>
              {calendar.map((day, index) => (
                <BriefRow
                  key={day.key}
                  leading={<DateTile date={day.date} month={day.month} today={data.today} />}
                  title={briefCalendarTitle(day)}
                  subtitle={briefCalendarSub(day)}
                  detail={day.total !== null ? briefMoney(day.total) : undefined}
                  detailColor={colors.label}
                  isFirst={index === 0}
                  onPress={() => open(day.key)}
                />
              ))}
            </Group>
          </>
        )}

        <View style={styles.footer}>
          {data.info > 0 && <Text style={styles.footnote}>{data.info} talep sadece bilgi için geldi.</Text>}
          {data.unread > 0 && <Text style={styles.footnote}>{data.unread} talep henüz okunuyor, birkaç dakika içinde burada olur.</Text>}
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  state: { flex: 1, justifyContent: "center", alignItems: "center" },
  allDone: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 11 },
  allDoneText: { flex: 1, gap: 3 },
  allDoneTitle: { ...type.headline, color: colors.label },
  allDoneNote: { ...type.subheadline, color: colors.secondaryLabel },
  footer: { gap: 6, paddingHorizontal: 36, paddingTop: 28, paddingBottom: 24 },
  footnote: { ...type.footnote, color: colors.secondaryLabel, textAlign: "center" },
});
