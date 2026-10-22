import { Image } from "expo-image";
import { Color } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { env } from "@/lib/env";
import { platformColor } from "@/lib/theme";

const PALETTE = [
  platformColor(Color.ios.systemBlue, "#3b82f6"),
  platformColor(Color.ios.systemPurple, "#9333ea"),
  platformColor(Color.ios.systemOrange, "#f97316"),
  platformColor(Color.ios.systemGreen, "#16a34a"),
  platformColor(Color.ios.systemPink, "#db2777"),
  platformColor(Color.ios.systemIndigo, "#4f46e5"),
  platformColor(Color.ios.systemTeal, "#0d9488"),
  platformColor(Color.ios.systemBrown, "#a16207"),
];

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toLocaleUpperCase("tr-TR"))
    .join("");

// The profile photo from the public user-avatars bucket, or the initials on a color picked from the name.
export function Avatar({ name, path, size }: { name: string; path?: string | null; size: number }) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (path) return <Image source={{ uri: `${env.supabaseUrl}/storage/v1/object/public/user-avatars/${path}` }} style={shape} accessibilityLabel={name} />;

  const color = PALETTE[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % PALETTE.length];
  return (
    <View style={[styles.circle, shape, { backgroundColor: color }]} accessibilityLabel={name}>
      <Text style={[styles.initials, { fontSize: size * 0.4 }]}>{initials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: "center", justifyContent: "center" },
  initials: { color: "#ffffff", fontWeight: "600" },
});
