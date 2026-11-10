import { Stack } from "expo-router";

import { TabStack } from "@/ui/tab-stack";

export default function TicketsLayout() {
  return (
    <TabStack>
      <Stack.Screen name="index" options={{ title: "Talepler", headerLargeTitleEnabled: true }} />
    </TabStack>
  );
}
