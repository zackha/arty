import { Button, Host, HStack, Label, Popover, RNHostView, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import { accessibilityLabel, buttonStyle, font, foregroundStyle, padding } from "@expo/ui/swift-ui/modifiers";
import type { TicketView, WorkspaceUser } from "@shared/types";
import { personName } from "@shared/utils/person";
import { useState } from "react";
import type { StyleProp, ViewStyle } from "react-native";

import { dateTime } from "@/lib/date";
import { Avatar } from "@/ui/avatar";

const secondary = foregroundStyle({ type: "hierarchical", style: "secondary" });

// As on the web: an eye and how many have seen an item; a tap lists who and when in the system popover.
export function SeenBy({ views, users, style }: { views: TicketView[]; users: Map<string, WorkspaceUser> | undefined; style?: StyleProp<ViewStyle> }) {
  const [isPresented, setIsPresented] = useState(false);
  if (!views.length) return null;
  const summary = `${views.length} kişi gördü`;

  return (
    <Host matchContents style={style}>
      <Popover isPresented={isPresented} onIsPresentedChange={setIsPresented}>
        <Popover.Trigger>
          <Button onPress={() => setIsPresented(true)} modifiers={[buttonStyle("plain"), accessibilityLabel(summary)]}>
            <Label title={String(views.length)} systemImage="eye" modifiers={[font({ textStyle: "footnote" }), secondary]} />
          </Button>
        </Popover.Trigger>
        <Popover.Content>
          <VStack alignment="leading" spacing={12} modifiers={[padding({ all: 16 })]}>
            <Text modifiers={[font({ textStyle: "footnote" }), secondary]}>{summary}</Text>
            {views.map((view) => {
              const person = users?.get(view.user_id);
              const name = personName(person);
              return (
                <HStack key={view.user_id} spacing={10}>
                  <RNHostView matchContents>
                    <Avatar name={name} path={person?.avatar_path} size={28} />
                  </RNHostView>
                  <Text modifiers={[font({ textStyle: "subheadline" })]}>{name}</Text>
                  <Spacer minLength={16} />
                  <Text modifiers={[font({ textStyle: "footnote" }), secondary]}>{dateTime(view.viewed_at)}</Text>
                </HStack>
              );
            })}
          </VStack>
        </Popover.Content>
      </Popover>
    </Host>
  );
}
