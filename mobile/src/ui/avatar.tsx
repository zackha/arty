import { AVATAR_COLORS, avatarHue, avatarInitials, avatarUrl } from "@shared/utils/avatar";
import { Image } from "expo-image";
import { StyleSheet, Text, View, useColorScheme } from "react-native";

import { env } from "@/lib/env";
import { colors } from "@/lib/theme";

// As on the web: the profile photo from the public user-avatars bucket on a neutral ground, or the initials on the
// colour picked from the name, with a faint rule around both
export function Avatar({ name, path, size }: { name: string; path?: string | null; size: number }) {
  useColorScheme();
  const shape = { width: size, height: size, borderRadius: size / 2 };
  const initials = avatarInitials(name);
  const { top, bottom, text } = AVATAR_COLORS[avatarHue(name)];

  return (
    <View style={[styles.circle, shape, { backgroundColor: colors.fill }]} accessibilityLabel={name}>
      {path ? (
        <Image source={{ uri: avatarUrl(env.supabaseUrl, path) }} style={shape} />
      ) : initials ? (
        <View style={[styles.circle, shape, { backgroundImage: `linear-gradient(${top}, ${bottom})` }]}>
          {/* Sized to the circle, which doesn't grow with the system text size */}
          <Text allowFontScaling={false} style={[styles.initials, { color: text, fontSize: size * 0.38 + 2 }]}>
            {initials}
          </Text>
        </View>
      ) : null}
      <View style={[StyleSheet.absoluteFill, styles.rule, { borderRadius: size / 2 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
  initials: { fontWeight: "600" },
  rule: { borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(0, 0, 0, 0.1)" },
});
