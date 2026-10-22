import { MENTION_REGEX } from "@shared/utils/ticket";
import type { ReactNode } from "react";
import { StyleSheet, Text, View, useColorScheme, type TextStyle } from "react-native";
import { Renderer, useMarkdown } from "react-native-marked";

import { colors, type } from "@/lib/theme";

// Mentions are stored as `[@ id="…" label="…"]`, the same as on the web. They become links with a
// mention: scheme, which this renderer draws as highlighted names instead of tappable links.
class ArtyRenderer extends Renderer {
  link(children: string | ReactNode[], href: string, styles?: TextStyle, title?: string) {
    if (!href.startsWith("mention:")) return super.link(children, href, styles, title);
    return (
      <Text key={this.getKey()} style={markdownStyles.mention}>
        {children}
      </Text>
    );
  }
}

const renderer = new ArtyRenderer();
const withMentionLinks = (value: string) => value.replace(MENTION_REGEX, (_match, id: string, label: string) => `[@${label}](mention:${id})`);

export function Markdown({ value }: { value: string }) {
  const colorScheme = useColorScheme() ?? undefined;
  const elements = useMarkdown(withMentionLinks(value), {
    colorScheme,
    renderer,
    theme: { colors: { text: colors.label, link: colors.tint, code: colors.secondaryLabel, border: colors.separator } },
    styles: { text: markdownStyles.text, paragraph: markdownStyles.paragraph, li: markdownStyles.text },
  });
  return <View>{elements}</View>;
}

const markdownStyles = StyleSheet.create({
  text: { ...type.body, color: colors.label, lineHeight: 23 },
  paragraph: { marginVertical: 3 },
  mention: { ...type.body, color: colors.tint, fontWeight: "600" },
});
