import type { WorkspaceUser } from "@shared/types";
import { personName } from "@shared/utils/person";
import { StyleSheet, Text, View } from "react-native";

import { dateTime, shortDate } from "@/lib/date";
import { colors, type } from "@/lib/theme";
import { Avatar } from "@/ui/avatar";
import { Group } from "@/ui/grouped";
import { Markdown } from "@/ui/markdown";

import { TICKET_STATUS } from "../ticket-meta";
import type { TimelineItem } from "../tickets.timeline";
import { SeenBy } from "./seen-by";
import { StatusIcon } from "./status-icon";

// A comment as its own grouped cell, with who has seen it; a status change as a quiet system line between them.
export function TimelineEntry({ item, users }: { item: TimelineItem; users: Map<string, WorkspaceUser> | undefined }) {
  const author = users?.get(item.actorId);
  const name = personName(author);
  const stamp = `${dateTime(item.at)}${item.kind === "comment" && item.edited ? " · düzenlendi" : ""}`;

  if (item.kind === "status") {
    return (
      <View style={styles.system}>
        <StatusIcon status={item.status} size={15} />
        <Text style={styles.systemText}>
          <Text style={styles.systemName}>{item.byArty ? "Arty" : name.split(" ")[0]}</Text> durumu {TICKET_STATUS[item.status].label} yaptı · {shortDate(item.at)}
        </Text>
      </View>
    );
  }

  return (
    <Group style={styles.comment}>
      <View style={styles.commentBody}>
        {/* Read as one: who wrote it and when; the text follows. */}
        <View style={styles.author} accessible accessibilityLabel={`${name}, ${stamp}`}>
          <Avatar name={name} path={author?.avatar_path} size={32} />
          <View>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.meta}>{stamp}</Text>
          </View>
        </View>
        <Markdown value={item.body} />
        <SeenBy views={item.seen} users={users} style={styles.seen} />
      </View>
    </Group>
  );
}

const styles = StyleSheet.create({
  system: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 24, paddingVertical: 12 },
  systemText: { ...type.footnote, color: colors.secondaryLabel },
  systemName: { fontWeight: "600", color: colors.label },
  comment: { marginBottom: 10 },
  commentBody: { padding: 16, gap: 8 },
  author: { flexDirection: "row", alignItems: "center", gap: 10 },
  name: { ...type.subheadline, fontWeight: "600", color: colors.label },
  meta: { ...type.footnote, color: colors.secondaryLabel },
  seen: { alignSelf: "flex-end" },
});
