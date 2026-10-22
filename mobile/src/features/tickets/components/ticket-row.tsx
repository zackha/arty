import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { listDate } from "@/lib/date";
import { colors, type } from "@/lib/theme";

import { TICKET_PRIORITY, TICKET_STATUS } from "../ticket-meta";
import type { TicketListItem } from "../tickets.types";
import { StatusIcon } from "./status-icon";

type Props = { ticket: TicketListItem; preview: string; isUnread: boolean; isFirst: boolean; isLast: boolean; onPress: () => void };

// One cell of an inset grouped section, laid out as Mail lists messages: the unread dot, the status,
// the title with the date, and "#number · latest activity" below.
export function TicketRow({ ticket, preview, isUnread, isFirst, isLast, onPress }: Props) {
  const isUrgent = ticket.priority === "urgent";
  const date = listDate(ticket.updated_at);
  const summary = [isUnread && "Okunmadı", ticket.title, TICKET_STATUS[ticket.status].label, isUrgent && TICKET_PRIORITY.urgent.label, preview, date];

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.cell, isFirst && styles.first, isLast && styles.last, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={summary.filter(Boolean).join(", ")}>
      <View style={styles.unread}>{isUnread && <View style={styles.dot} />}</View>
      <StatusIcon status={ticket.status} />
      <View style={[styles.body, !isLast && styles.separator]}>
        <View style={styles.titleLine}>
          <Text style={[styles.title, isUnread && styles.titleUnread]} numberOfLines={1}>
            {ticket.title}
          </Text>
          {isUrgent && <SymbolView name={{ ios: "exclamationmark.square.fill", android: "error" }} tintColor={TICKET_PRIORITY.urgent.color} size={15} />}
          <Text style={styles.secondary}>{date}</Text>
          <SymbolView name={{ ios: "chevron.right", android: "chevron_right" }} tintColor={colors.tertiaryLabel} size={13} weight="semibold" />
        </View>
        <Text style={styles.secondary} numberOfLines={1}>
          #{ticket.number}
          {preview ? ` · ${preview}` : ""}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cell: { flexDirection: "row", alignItems: "center", marginHorizontal: 16, paddingLeft: 6, backgroundColor: colors.cell },
  first: { borderTopLeftRadius: 26, borderTopRightRadius: 26 },
  last: { borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
  pressed: { backgroundColor: colors.cellPressed },
  unread: { width: 16, alignItems: "center" },
  dot: { width: 9, height: 9, borderRadius: 4.5, backgroundColor: colors.tint },
  body: { flex: 1, gap: 3, marginLeft: 12, paddingVertical: 11, paddingRight: 16 },
  separator: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.separator },
  titleLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { ...type.body, color: colors.label, flex: 1 },
  titleUnread: { fontWeight: "600" },
  secondary: { ...type.subheadline, color: colors.secondaryLabel },
});
