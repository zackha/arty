import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";

import { colors, type } from "@/lib/theme";

type Props = { symbol: SymbolViewProps["name"]; title: string; description: string; action?: { label: string; onPress: () => void }; style?: ViewStyle };

// An empty or failed screen as iOS shows it (ContentUnavailableView): a large symbol, a title, a line of explanation.
export function ContentUnavailable({ symbol, title, description, action, style }: Props) {
  return (
    <View style={[styles.container, style]}>
      <SymbolView name={symbol} tintColor={colors.secondaryLabel} size={48} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
      {action && (
        <Pressable style={styles.action} onPress={action.onPress} accessibilityRole="button">
          <Text style={styles.actionLabel}>{action.label}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", paddingHorizontal: 40 },
  title: { ...type.title2, color: colors.label, textAlign: "center", marginTop: 16 },
  description: { ...type.subheadline, color: colors.secondaryLabel, textAlign: "center", marginTop: 6 },
  action: { padding: 12, marginTop: 4 },
  actionLabel: { ...type.body, color: colors.tint },
});
