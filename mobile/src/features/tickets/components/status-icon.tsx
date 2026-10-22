import type { TicketStatus } from "@shared/types";
import { SymbolView } from "expo-symbols";

import { TICKET_STATUS } from "../ticket-meta";

export function StatusIcon({ status, size = 22 }: { status: TicketStatus; size?: number }) {
  const { symbol, color, label } = TICKET_STATUS[status];
  return <SymbolView name={symbol} tintColor={color} size={size} accessibilityLabel={label} />;
}
