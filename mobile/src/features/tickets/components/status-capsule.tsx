import type { TicketStatus } from "@shared/types";
import { StyleSheet, Text, View } from "react-native";

import { type } from "@/lib/theme";

import { TICKET_STATUS } from "../ticket-meta";
import { StatusIcon } from "./status-icon";

// The status on a tint of its own color. System colors can't take an alpha, so the tint is a faded layer.
// VoiceOver reads it once, as one element, rather than the symbol and the label each.
export function StatusCapsule({ status }: { status: TicketStatus }) {
  const { label, color } = TICKET_STATUS[status];
  return (
    <View style={styles.capsule} accessible accessibilityLabel={`Durum: ${label}`}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: color, opacity: 0.15 }]} />
      <StatusIcon status={status} size={17} />
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  capsule: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    borderRadius: 999,
    overflow: "hidden",
    paddingVertical: 6,
    paddingLeft: 9,
    paddingRight: 12,
  },
  label: { ...type.subheadline, fontWeight: "600" },
});
