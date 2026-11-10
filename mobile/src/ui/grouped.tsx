import type { ReactNode } from "react";
import { StyleSheet, Text, View, type ViewStyle } from "react-native";

import { colors, type } from "@/lib/theme";

// Pieces of an iOS inset grouped list.

export const SectionHeader = ({ title }: { title: string }) => <Text style={styles.header}>{title}</Text>;

export const Group = ({ children, style }: { children: ReactNode; style?: ViewStyle }) => <View style={[styles.group, style]}>{children}</View>;

// The hairline over the top of every row but the first, across the view it is placed in (from where the row's text
// starts). A view of its own rather than a border: a border switched on in a row the list reused, or React kept when
// the rows moved, didn't always show.
export const RowSeparator = () => <View style={styles.separator} />;

// A label on the left and its value on the right.
export function GroupRow({ label, children, isFirst }: { label: string; children: ReactNode; isFirst?: boolean }) {
  return (
    <View style={styles.row}>
      {!isFirst && <RowSeparator />}
      <Text style={styles.label}>{label}</Text>
      <View style={styles.value}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { ...type.footnote, color: colors.secondaryLabel, paddingHorizontal: 36, paddingTop: 22, paddingBottom: 7 },
  group: { marginHorizontal: 16, backgroundColor: colors.cell, borderRadius: 26, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", minHeight: 52, marginLeft: 16, paddingRight: 16, gap: 12 },
  separator: { position: "absolute", top: 0, left: 0, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: colors.separator },
  label: { ...type.body, color: colors.label, flex: 1 },
  value: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
});
