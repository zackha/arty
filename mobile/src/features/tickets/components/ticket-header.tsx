import type { WorkspaceUser } from "@shared/types";
import { StyleSheet, Text, View } from "react-native";

import { personName } from "@/features/workspace/workspace.api";
import { dateTime } from "@/lib/date";
import { colors, type } from "@/lib/theme";
import { Avatar } from "@/ui/avatar";
import { Group, GroupRow } from "@/ui/grouped";

import { TICKET_PRIORITY } from "../ticket-meta";
import type { TicketSummary } from "../tickets.types";
import { StatusCapsule } from "./status-capsule";

// Title, status and the facts about the ticket, as one inset group.
export function TicketHeader({ ticket, users }: { ticket: TicketSummary; users: Map<string, WorkspaceUser> | undefined }) {
  const priority = TICKET_PRIORITY[ticket.priority];
  const assignee = ticket.assigned_to ? users?.get(ticket.assigned_to) : undefined;
  const creator = users?.get(ticket.created_by);

  return (
    <>
      <View style={styles.top}>
        <Text style={styles.title}>{ticket.title}</Text>
        <StatusCapsule status={ticket.status} />
      </View>
      <Group>
        <GroupRow label="Öncelik" isFirst>
          <View style={[styles.dot, { backgroundColor: priority.color }]} />
          <Text style={styles.value}>{priority.label}</Text>
        </GroupRow>
        <GroupRow label="Sorumlu">
          {assignee && <Avatar name={personName(assignee)} path={assignee.avatar_path} size={24} />}
          <Text style={styles.value} numberOfLines={1}>
            {assignee ? personName(assignee) : "Atanmadı"}
          </Text>
        </GroupRow>
        <GroupRow label="Açan">
          {creator && <Avatar name={personName(creator)} path={creator.avatar_path} size={24} />}
          <Text style={styles.value} numberOfLines={1}>
            {personName(creator)}
          </Text>
        </GroupRow>
        <GroupRow label="Oluşturulma">
          <Text style={styles.value}>{dateTime(ticket.created_at)}</Text>
        </GroupRow>
      </Group>
    </>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 18, gap: 14 },
  title: { ...type.title, color: colors.label },
  dot: { width: 10, height: 10, borderRadius: 5 },
  value: { ...type.body, color: colors.secondaryLabel },
});
