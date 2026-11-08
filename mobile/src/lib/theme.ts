import { Color } from "expo-router";
import { Platform, type ColorValue } from "react-native";

// System colors: iOS semantic colors and Android Material 3 dynamic colors, both following light and dark mode.
// Components that use them call useColorScheme() so Android repaints when the theme changes.
export const platformColor = (ios: ColorValue, android: ColorValue) => Platform.select({ ios, default: android });

export const colors = {
  label: platformColor(Color.ios.label, Color.android.dynamic.onSurface),
  secondaryLabel: platformColor(Color.ios.secondaryLabel, Color.android.dynamic.onSurfaceVariant),
  tertiaryLabel: platformColor(Color.ios.tertiaryLabel, Color.android.dynamic.outline),
  // The gray iOS fills medium-size shapes with: a control that can't be used yet, an avatar behind its photo.
  fill: platformColor(Color.ios.tertiarySystemFill, Color.android.dynamic.surfaceContainerHighest),
  placeholder: platformColor(Color.ios.placeholderText, Color.android.dynamic.onSurfaceVariant),
  background: platformColor(Color.ios.systemGroupedBackground, Color.android.dynamic.surface),
  cell: platformColor(Color.ios.secondarySystemGroupedBackground, Color.android.dynamic.surfaceContainer),
  cellPressed: platformColor(Color.ios.systemGray4, Color.android.dynamic.surfaceContainerHighest),
  separator: platformColor(Color.ios.separator, Color.android.dynamic.outlineVariant),
  tint: platformColor(Color.ios.systemBlue, Color.android.dynamic.primary),
  onTint: platformColor("#ffffff", Color.android.dynamic.onPrimary),
  destructive: platformColor(Color.ios.systemRed, Color.android.dynamic.error),
};

// iOS text styles, in points.
export const type = {
  title: { fontSize: 28, fontWeight: "700" },
  title2: { fontSize: 22, fontWeight: "700" },
  title3: { fontSize: 20, fontWeight: "600" },
  body: { fontSize: 17 },
  headline: { fontSize: 17, fontWeight: "600" },
  subheadline: { fontSize: 15 },
  footnote: { fontSize: 13 },
} as const;
