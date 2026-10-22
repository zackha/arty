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
    <Stack screenOptions={{ contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="index" options={{ title: "Talepler", headerLargeTitleEnabled: true }} />
      <Stack.Screen name="ticket/[id]" options={{ title: "" }} />
    </Stack>
  );
}
