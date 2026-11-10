import type { DailyBriefData, DailyBriefItem } from "@shared/types";
import { briefCalendarSub, briefCalendarTitle, briefMoney, briefWait, type BriefCalendarRow } from "@shared/utils/brief";
import { personName } from "@shared/utils/person";
import { Button, Host, Text as SwiftText } from "@expo/ui/swift-ui";
import { accessibilityLabel, buttonBorderShape, buttonStyle, controlSize, frame, labelStyle } from "@expo/ui/swift-ui/modifiers";
import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View, useColorScheme, type ColorValue } from "react-native";

import { useUsers } from "@/features/workspace/use-users";
import { shortDate } from "@/lib/date";
import { colors, type } from "@/lib/theme";
import { Avatar } from "@/ui/avatar";
import { Group, RowSeparator, SectionHeader } from "@/ui/grouped";

import { BriefRow } from "./brief-row";
import { DateTile } from "./date-tile";

const ISSUES: Record<string, string> = { contradiction: "Çelişki", unanswered: "Cevapsız soru", wrong_date: "Yanlış tarih", missing: "Eksik bilgi" };

// The sheet a brief row opens: a close button over its top corner and, scrolling under it, what the row is about.
export function BriefSheet({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  return (
    <View style={styles.sheet}>
      <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
      {/* The system's close button: outside a toolbar it needs telling to be the round Liquid Glass xmark. */}
      <Host matchContents style={styles.close}>
        <Button
          role="close"
          onPress={onClose}
          modifiers={[labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), controlSize("large"), accessibilityLabel("Kapat")]}
        />
      </Host>
    </View>
  );
}

const Capsule = ({ text, color = colors.label }: { text: string; color?: ColorValue }) => (
  <View style={styles.capsule}>
    <Text style={[styles.capsuleText, { color }]}>{text}</Text>
  </View>
);

// Why a ticket is in the brief: who it is about, how long it has waited, the AI's summary and the messages it rests on.
export function EntryDetail({ entry, today, stuck, onOpen }: { entry: DailyBriefItem; today: string; stuck: boolean; onOpen: () => void }) {
  useColorScheme();
  const users = useUsers();
  const person = (id: string) => users.data?.get(id);
  const wait = briefWait(entry, today);
  // Who keeps the person waiting, or for stuck work who has it: someone in the organization, or someone outside it
  const who = stuck ? entry.holder.user_id : entry.since_by;
  const outsider = stuck && !who ? entry.holder.outsider : null;
  const member = who ? person(who) : undefined;
  const name = who ? personName(member) : outsider;

  return (
    <>
      <View style={styles.who}>
        {who && <Avatar name={name ?? ""} path={member?.avatar_path} size={26} />}
        {outsider && (
          <View style={styles.outsider}>
            <SymbolView name={{ ios: "building.2.fill", android: "business" }} tintColor="#ffffff" size={14} />
          </View>
        )}
        <Text style={styles.whoText} numberOfLines={1}>
          {name && <Text style={styles.whoName}>{name} · </Text>}#{entry.number}
        </Text>
      </View>
      <Text style={styles.title}>{entry.title}</Text>
      <View style={styles.capsules}>
        <Capsule text={wait.text} color={wait.late ? colors.red : undefined} />
        {entry.issue && <Capsule text={ISSUES[entry.issue.kind] ?? "Sorun"} color={colors.orange} />}
      </View>
      <Text style={styles.summary}>{entry.summary}</Text>

      {entry.quotes.length > 0 && (
        <>
          <SectionHeader title="NEDEN BURADA" />
          <Group>
            {entry.quotes.map((quote, index) => {
              // A run of quotes from one message names who and when once
              const sameSource = entry.quotes[index - 1]?.id === quote.id;
              const showWriter = !sameSource && !!quote.by;
              const writer = quote.by ? person(quote.by) : undefined;
              const writerName = personName(writer);
              return (
                <View key={`${quote.id}${index}`} style={styles.quote}>
                  {index > 0 && !sameSource && <RowSeparator />}
                  {showWriter ? <Avatar name={writerName} path={writer?.avatar_path} size={26} /> : <View style={styles.quoteGap} />}
                  <View style={styles.quoteBody}>
                    {showWriter && (
                      <Text style={styles.quoteWho}>
                        <Text style={styles.whoName}>{writerName}</Text>
                        {quote.at ? `  ${shortDate(quote.at)}` : ""}
                      </Text>
                    )}
                    <Text style={styles.quoteText}>{quote.text}</Text>
                  </View>
                </View>
              );
            })}
          </Group>
        </>
      )}

      <Host matchContents={{ vertical: true }} ignoreSafeArea="container" style={styles.action}>
        <Button onPress={onOpen} modifiers={[buttonStyle("glassProminent"), controlSize("large")]}>
          <SwiftText modifiers={[frame({ maxWidth: Infinity })]}>Talebi Aç</SwiftText>
        </Button>
      </Host>
    </>
  );
}

// Finished tickets that are still in the person's lists, each opening its ticket.
export function DoneDetail({ brief, onOpen }: { brief: DailyBriefData; onOpen: (ticketId: string) => void }) {
  useColorScheme();
  const users = useUsers();

  return (
    <>
      <Text style={[styles.title, styles.titleAlone]}>Bitmiş ama sizde görünen işler</Text>
      <Text style={styles.note}>Bu taleplerde sizden beklenen kalmadı; kapatılmayı bekliyorlar.</Text>
      <Group style={styles.list}>
        {brief.done.map((entry, index) => (
          <BriefRow
            key={entry.ticket_id}
            title={entry.title}
            detail={entry.holder.user_id ? `${personName(users.data?.get(entry.holder.user_id))} devam ediyor` : `#${entry.number}`}
            chevron
            isFirst={index === 0}
            onPress={() => onOpen(entry.ticket_id)}
          />
        ))}
      </Group>
    </>
  );
}

// A calendar row: its day, what goes out, and each item with its amount, the unsure ones marked.
export function DayDetail({ day, today, onOpen }: { day: BriefCalendarRow; today: string; onOpen: (ticketId: string) => void }) {
  useColorScheme();

  return (
    <>
      <View style={styles.who}>
        <DateTile date={day.date} month={day.month} today={today} />
        <Text style={styles.whoText}>{briefCalendarSub(day)}</Text>
      </View>
      <Text style={styles.title}>{briefCalendarTitle(day)}</Text>
      {day.total !== null && (
        <View style={styles.capsules}>
          <Capsule text={briefMoney(day.total)} />
        </View>
      )}
      <Group style={styles.list}>
        {day.items.map((item, index) => (
          <BriefRow
            key={`${item.ticket_id}${item.label}`}
            title={item.label}
            subtitle={item.disputed ? "Belirsiz" : undefined}
            warning={item.disputed}
            detail={item.amount ?? `#${item.number}`}
            chevron
            isFirst={index === 0}
            onPress={() => onOpen(item.ticket_id)}
          />
        ))}
      </Group>
    </>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1 },
  content: { paddingTop: 24, paddingBottom: 32 },
  close: { position: "absolute", top: 16, right: 16 },
  who: { flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 20, paddingRight: 72 },
  outsider: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: colors.tertiaryLabel },
  whoText: { ...type.subheadline, color: colors.secondaryLabel, flexShrink: 1 },
  whoName: { fontWeight: "600", color: colors.label },
  title: { ...type.title2, color: colors.label, paddingHorizontal: 20, marginTop: 10 },
  titleAlone: { paddingRight: 72, marginTop: 4 },
  capsules: { flexDirection: "row", flexWrap: "wrap", gap: 6, paddingHorizontal: 20, marginTop: 10 },
  capsule: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: colors.fill },
  capsuleText: { ...type.footnote, fontWeight: "600" },
  summary: { ...type.body, color: colors.label, paddingHorizontal: 20, marginTop: 14 },
  note: { ...type.subheadline, color: colors.secondaryLabel, paddingHorizontal: 20, marginTop: 8 },
  list: { marginTop: 20 },
  quote: { flexDirection: "row", gap: 10, paddingHorizontal: 16, paddingVertical: 11 },
  quoteGap: { width: 26 },
  quoteBody: { flex: 1, gap: 2 },
  quoteWho: { ...type.footnote, color: colors.secondaryLabel },
  quoteText: { ...type.subheadline, color: colors.label },
  action: { marginHorizontal: 20, marginTop: 24 },
});
