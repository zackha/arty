import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, useColorScheme, type ColorValue } from "react-native";

import { colors, type } from "@/lib/theme";
import { RowSeparator } from "@/ui/grouped";

type Props = {
  title: string;
  subtitle?: string;
  // The subtitle names a problem in the ticket, such as two amounts that don't agree
  warning?: boolean;
  detail?: string;
  detailColor?: ColorValue;
  leading?: ReactNode;
  // Opens a ticket, rather than the sheet that explains the row
  chevron?: boolean;
  isFirst: boolean;
  onPress: () => void;
};

// One row of a brief group, measured as the ticket list's rows are: title and one line under it, what the row is
// about on the right, a hairline between rows from where the text starts.
export function BriefRow({ title, subtitle, warning, detail, detailColor = colors.secondaryLabel, leading, chevron, isFirst, onPress }: Props) {
  useColorScheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle, detail].filter(Boolean).join(", ")}>
      {leading}
      <View style={styles.body}>
        {!isFirst && <RowSeparator />}
        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle && (
            <View style={styles.subtitleLine}>
              {warning && <SymbolView name={{ ios: "exclamationmark.triangle.fill", android: "warning" }} tintColor={colors.orange} size={13} />}
              <Text style={styles.subtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            </View>
          )}
        </View>
        {detail && <Text style={[styles.detail, { color: detailColor }]}>{detail}</Text>}
        {chevron && <SymbolView name={{ ios: "chevron.right", android: "chevron_right" }} tintColor={colors.tertiaryLabel} size={13} weight="semibold" />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 16 },
  pressed: { backgroundColor: colors.cellPressed },
  body: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 11, paddingRight: 16 },
  text: { flex: 1, gap: 3 },
  title: { ...type.body, color: colors.label },
  subtitleLine: { flexDirection: "row", alignItems: "center", gap: 4 },
  subtitle: { ...type.subheadline, color: colors.secondaryLabel, flexShrink: 1 },
  detail: { ...type.subheadline },
});
