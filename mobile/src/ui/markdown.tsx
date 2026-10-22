import { MENTION_REGEX } from "@shared/utils/ticket";
import * as WebBrowser from "expo-web-browser";
import type { ReactNode } from "react";
import { Linking, StyleSheet, Text, View, useColorScheme, type TextStyle } from "react-native";
import { Renderer, useMarkdown } from "react-native-marked";

import { colors, type } from "@/lib/theme";

// Web pages open in Safari inside the app, as Apple apps do; mail and phone links go to their apps.
const openLink = (href: string) => (/^https?:/i.test(href) ? WebBrowser.openBrowserAsync(href) : Linking.openURL(href));

// Mentions are stored as `[@ id="…" label="…"]`, the same as on the web. They become links with a
// mention: scheme, which this renderer draws as highlighted names instead of tappable links.
class ArtyRenderer extends Renderer {
  link(children: string | ReactNode[], href: string, styles?: TextStyle) {
    if (href.startsWith("mention:")) {
      return (
        <Text key={this.getKey()} style={markdownStyles.mention}>
          {children}
        </Text>
      );
    }
    return (
      <Text key={this.getKey()} style={styles} accessibilityRole="link" onPress={() => void openLink(href).catch(() => null)}>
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
    styles: { text: markdownStyles.text, paragraph: markdownStyles.paragraph, li: markdownStyles.text, link: markdownStyles.link },
  });
  // Paragraphs are spaced by their margins; the container takes back the outer ones, so the text sits flush in its cell.
  return <View style={markdownStyles.blocks}>{elements}</View>;
}

const markdownStyles = StyleSheet.create({
  text: { ...type.body, color: colors.label, lineHeight: 23 },
  paragraph: { paddingVertical: 0, marginVertical: 6 },
  blocks: { marginVertical: -6 },
  link: { fontStyle: "normal" },
  mention: { ...type.body, color: colors.tint, fontWeight: "600" },
});
