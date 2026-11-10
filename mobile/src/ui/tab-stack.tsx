import { Stack } from "expo-router";
import type { ReactNode } from "react";
import { useColorScheme } from "react-native";

import { colors } from "@/lib/theme";

// A tab's own stack: its first screen (children), then the tickets it opens, which every tab shares
// (app/(app)/(tickets,brief)/ticket). Content scrolling under the bar fades into a soft blur (iOS 26), as in Mail,
// instead of a hard cut and line.
export function TabStack({ children }: { children: ReactNode }) {
  useColorScheme();

  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: colors.background }, scrollEdgeEffects: { top: "soft" } }}>
      {children}
      <Stack.Screen name="ticket/[id]" options={{ title: "" }} />
    </Stack>
  );
}
