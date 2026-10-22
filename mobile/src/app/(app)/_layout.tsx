import { Stack } from "expo-router";
import { useColorScheme } from "react-native";

import { useMe } from "@/features/me/use-me";
import { useTicketsRealtime } from "@/features/tickets/tickets.realtime";
import { colors } from "@/lib/theme";

// Signed-in screens. Ticket updates stream in here once, for every screen below.
export default function SignedInLayout() {
  useColorScheme();
  const { data: me } = useMe();
  useTicketsRealtime(me?.org_id);

  return (
    // Content scrolling under the bar fades into a soft blur (iOS 26), as in Mail, instead of a hard cut and line.
    <Stack screenOptions={{ contentStyle: { backgroundColor: colors.background }, scrollEdgeEffects: { top: "soft" } }}>
      <Stack.Screen name="index" options={{ title: "Talepler", headerLargeTitleEnabled: true }} />
      <Stack.Screen name="ticket/[id]" options={{ title: "" }} />
      {/* A clear background lets iOS 26 draw the sheet as Liquid Glass. */}
      <Stack.Screen
        name="account"
        options={{
          presentation: "formSheet",
          sheetAllowedDetents: "fitToContents",
          sheetGrabberVisible: true,
          headerShown: false,
          contentStyle: { backgroundColor: "transparent" },
        }}
      />
    </Stack>
  );
}
