import type { TicketPriority, TicketStatus } from "@shared/types";
import { TICKET_PRIORITY_LABELS, TICKET_STATUS_LABELS } from "@shared/utils/ticket";
import type { SymbolViewProps } from "expo-symbols";
import type { ColorValue } from "react-native";

import { colors } from "@/lib/theme";

// The web's status symbols (SF Symbols on iOS, Material Symbols on Android) in system colors.
export const TICKET_STATUS: Record<TicketStatus, { label: string; symbol: SymbolViewProps["name"]; color: ColorValue }> = {
  open: {
    label: TICKET_STATUS_LABELS.open,
    symbol: { ios: "smallcircle.filled.circle", android: "radio_button_checked" },
    color: colors.green,
  },
  in_progress: {
    label: TICKET_STATUS_LABELS.in_progress,
    symbol: { ios: "clock.fill", android: "schedule" },
    color: colors.orange,
  },
  resolved: {
    label: TICKET_STATUS_LABELS.resolved,
    symbol: { ios: "checkmark.circle.fill", android: "check_circle" },
    color: colors.blue,
  },
  closed: {
    label: TICKET_STATUS_LABELS.closed,
    symbol: { ios: "checkmark.circle.fill", android: "check_circle" },
    color: colors.purple,
  },
};

export const TICKET_PRIORITY: Record<TicketPriority, { label: string; color: ColorValue }> = {
  low: { label: TICKET_PRIORITY_LABELS.low, color: colors.gray },
  medium: { label: TICKET_PRIORITY_LABELS.medium, color: colors.teal },
  high: { label: TICKET_PRIORITY_LABELS.high, color: colors.orange },
  urgent: { label: TICKET_PRIORITY_LABELS.urgent, color: colors.red },
};
