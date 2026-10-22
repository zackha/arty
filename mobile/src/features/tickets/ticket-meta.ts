import type { TicketPriority, TicketStatus } from "@shared/types";
import { TICKET_PRIORITY_LABELS, TICKET_STATUS_LABELS } from "@shared/utils/ticket";
import { Color } from "expo-router";
import type { SymbolViewProps } from "expo-symbols";
import type { ColorValue } from "react-native";

import { platformColor } from "@/lib/theme";

// The web's status symbols (SF Symbols on iOS, Material Symbols on Android) in system colors.
export const TICKET_STATUS: Record<TicketStatus, { label: string; symbol: SymbolViewProps["name"]; color: ColorValue }> = {
  open: {
    label: TICKET_STATUS_LABELS.open,
    symbol: { ios: "smallcircle.filled.circle", android: "radio_button_checked" },
    color: platformColor(Color.ios.systemGreen, "#16a34a"),
  },
  in_progress: {
    label: TICKET_STATUS_LABELS.in_progress,
    symbol: { ios: "clock.fill", android: "schedule" },
    color: platformColor(Color.ios.systemOrange, "#f97316"),
  },
  resolved: {
    label: TICKET_STATUS_LABELS.resolved,
    symbol: { ios: "checkmark.circle.fill", android: "check_circle" },
    color: platformColor(Color.ios.systemBlue, "#3b82f6"),
  },
  closed: {
    label: TICKET_STATUS_LABELS.closed,
    symbol: { ios: "checkmark.circle.fill", android: "check_circle" },
    color: platformColor(Color.ios.systemPurple, "#9333ea"),
  },
};

export const TICKET_PRIORITY: Record<TicketPriority, { label: string; color: ColorValue }> = {
  low: { label: TICKET_PRIORITY_LABELS.low, color: platformColor(Color.ios.systemGray, "#71717a") },
  medium: { label: TICKET_PRIORITY_LABELS.medium, color: platformColor(Color.ios.systemTeal, "#0ea5e9") },
  high: { label: TICKET_PRIORITY_LABELS.high, color: platformColor(Color.ios.systemOrange, "#f97316") },
  urgent: { label: TICKET_PRIORITY_LABELS.urgent, color: platformColor(Color.ios.systemRed, "#dc2626") },
};
