// A person without a photo is shown by initials on a colour picked from the name, the same on every surface: the web
// app, the mobile app and emails all read this file. Plain ES2015 that Hermes runs too; it has no Intl.Segmenter, so a
// letter is the first code point.

// Arty's palette in its original order, as Tailwind's 200 → 300 ground and 900 letters in sRGB hex (React Native and
// email clients don't read oklch). Every pair passes WCAG AA. With the same sum below, everyone keeps their colour.
export const AVATAR_COLORS = {
  rose: { top: "#ffccd3", bottom: "#ffa1ad", text: "#8b0836" },
  orange: { top: "#ffd6a7", bottom: "#ffb86a", text: "#7e2a0c" },
  yellow: { top: "#fff085", bottom: "#ffdf20", text: "#733e0a" },
  lime: { top: "#d8f999", bottom: "#bbf451", text: "#35530e" },
  emerald: { top: "#a4f4cf", bottom: "#5ee9b5", text: "#004f3b" },
  cyan: { top: "#a2f4fd", bottom: "#53eafd", text: "#104e64" },
  sky: { top: "#b8e6fe", bottom: "#74d4ff", text: "#024a70" },
  blue: { top: "#bedbff", bottom: "#8ec5ff", text: "#1c398e" },
  indigo: { top: "#c6d2ff", bottom: "#a3b3ff", text: "#312c85" },
  violet: { top: "#ddd6ff", bottom: "#c4b4ff", text: "#4d179a" },
  fuchsia: { top: "#f6cfff", bottom: "#f4a8ff", text: "#721378" },
  zinc: { top: "#e4e4e7", bottom: "#d4d4d8", text: "#18181b" },
  stone: { top: "#e7e5e4", bottom: "#d6d3d1", text: "#1c1917" },
} as const;
export type AvatarHue = keyof typeof AVATAR_COLORS;
const HUES = Object.keys(AVATAR_COLORS) as AvatarHue[];

// The sum of the letters' codes: one name always gives the same hue
export const avatarHue = (name: string): AvatarHue => {
  const sum = Array.from(name.trim()).reduce((total, char) => total + char.charCodeAt(0), 0);
  return HUES[sum % HUES.length]!;
};

// A profile photo's address in the public user-avatars bucket, for surfaces without the Supabase client (mobile, emails)
export const avatarUrl = (supabaseUrl: string, path: string) => `${supabaseUrl}/storage/v1/object/public/user-avatars/${encodeURI(path)}`;

// First letters of the first and last word: "Ayşe Nur Yılmaz" → "AY", "ali veli" → "AV", "" → ""
export const avatarInitials = (name: string) => {
  const words = name.normalize("NFC").trim().split(/\s+/);
  const last = words.length > 1 ? words[words.length - 1]! : "";
  return [words[0]!, last]
    .map((word) => [...word][0] ?? "")
    .join("")
    .toLocaleUpperCase("tr-TR");
};
