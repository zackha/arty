import { NativeTabs } from "expo-router/native-tabs";
import { useColorScheme } from "react-native";

import { useBrief } from "@/features/brief/use-brief";
import { useMe } from "@/features/me/use-me";
import { useTicketsRealtime } from "@/features/tickets/tickets.realtime";

// Signed-in screens, in the system's tab bar (Liquid Glass on iOS 26, shrinking while a list scrolls down). Ticket
// updates stream in here once, for every tab.
export default function SignedInLayout() {
  useColorScheme();
  const { data: me } = useMe();
  const { data: brief } = useBrief();
  useTicketsRealtime(me?.org_id);

  // How much is waiting on the person, on the brief's tab
  const expected = brief?.enabled ? brief.expected.length : 0;

  return (
    <NativeTabs minimizeBehavior="onScrollDown">
      <NativeTabs.Trigger name="(tickets)">
        <NativeTabs.Trigger.Icon sf={{ default: "tray.full", selected: "tray.full.fill" }} md="inbox" />
        <NativeTabs.Trigger.Label>Talepler</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      {/* Gone only once the organization is known to have the brief off: hiding a tab resets the navigation. */}
      <NativeTabs.Trigger name="(brief)" hidden={brief?.enabled === false}>
        <NativeTabs.Trigger.Icon sf="sparkles" md="auto_awesome" />
        <NativeTabs.Trigger.Label>Özet</NativeTabs.Trigger.Label>
        {expected > 0 && <NativeTabs.Trigger.Badge>{String(expected)}</NativeTabs.Trigger.Badge>}
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
