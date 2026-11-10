import { Stack } from "expo-router";

import { TabStack } from "@/ui/tab-stack";

// The brief's own route is /brief: "/" is the ticket list's.
export const unstable_settings = { anchor: "brief/index" };

export default function BriefLayout() {
  return (
    <TabStack>
      <Stack.Screen name="brief/index" options={{ title: "Özet", headerLargeTitleEnabled: true }} />
      {/* Half the screen, pulled up to full; a clear background lets iOS 26 draw it as Liquid Glass. */}
      <Stack.Screen
        name="brief/[key]"
        options={{
          presentation: "formSheet",
          sheetAllowedDetents: [0.6, 1],
          sheetGrabberVisible: true,
          headerShown: false,
          contentStyle: { backgroundColor: "transparent" },
        }}
      />
    </TabStack>
  );
}
