import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { listDate } from "@/lib/date";
import { colors, type } from "@/lib/theme";

import type { TicketListItem } from "../tickets.types";
import { StatusIcon } from "./status-icon";

type Props = { ticket: TicketListItem; isFirst: boolean; isLast: boolean; onPress: () => void };

// One cell of an inset grouped section: status, title, "#number · creator", date.
export function TicketRow({ ticket, isFirst, isLast, onPress }: Props) {
  const creator = ticket.created_by_user ? `${ticket.created_by_user.first_name} ${ticket.created_by_user.last_name}` : "";

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.cell, isFirst && styles.first, isLast && styles.last, pressed && styles.pressed]}
      accessibilityRole="button">
      <StatusIcon status={ticket.status} />
      <View style={[styles.body, !isLast && styles.separator]}>
        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={1}>
            {ticket.title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            #{ticket.number}
            {creator ? ` · ${creator}` : ""}
          </Text>
        </View>
        <Text style={styles.date}>{listDate(ticket.updated_at)}</Text>
        <SymbolView name={{ ios: "chevron.right", android: "chevron_right" }} tintColor={colors.tertiaryLabel} size={13} weight="semibold" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cell: { flexDirection: "row", alignItems: "center", gap: 14, marginHorizontal: 16, paddingLeft: 16, backgroundColor: colors.cell },
  first: { borderTopLeftRadius: 26, borderTopRightRadius: 26 },
  last: { borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
  pressed: { backgroundColor: colors.cellPressed },
  body: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 11, paddingRight: 16 },
  separator: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.separator },
  text: { flex: 1, gap: 2 },
  title: { ...type.body, color: colors.label },
  subtitle: { ...type.footnote, color: colors.secondaryLabel },
  date: { ...type.subheadline, color: colors.secondaryLabel },
});
