import { briefMonth } from "@shared/utils/brief";
import { StyleSheet, Text, View, useColorScheme } from "react-native";

import { colors } from "@/lib/theme";

// A small calendar page, as on the web brief: the month on top (red, filled red for today), the day under it; without a
// day it stands for the whole month.
export function DateTile({ date, month, today }: { date: string | null; month: string | null; today: string }) {
  useColorScheme();
  const isToday = date === today;

  return (
    <View style={styles.tile}>
      <Text style={[styles.month, isToday && styles.today]} allowFontScaling={false}>
        {briefMonth(date ?? `${month}-01`).toLocaleUpperCase("tr")}
      </Text>
      <Text style={date ? styles.day : styles.whole} allowFontScaling={false}>
        {date ? Number(date.slice(8)) : "içi"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: 32,
    height: 36,
    borderRadius: 9,
    borderCurve: "continuous",
    overflow: "hidden",
    alignItems: "center",
    backgroundColor: colors.cell,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.separator,
  },
  month: { alignSelf: "stretch", textAlign: "center", fontSize: 8, lineHeight: 11, fontWeight: "600", letterSpacing: 0.3, color: colors.red },
  today: { backgroundColor: colors.red, color: "#ffffff" },
  day: { fontSize: 15, lineHeight: 21, fontWeight: "500", color: colors.label },
  whole: { fontSize: 11, lineHeight: 21, color: colors.secondaryLabel },
});
