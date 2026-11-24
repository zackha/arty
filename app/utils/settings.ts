import type { InjectionKey, Ref } from "vue";

// Ayarlar's panes: Profil is the sidebar's account card, the rest follow in groups. `managerOnly` panes are the
// organization's, hidden from members.
export type SettingsSection = "profile" | "notifications" | "apps" | "organization" | "users" | "teams" | "billing" | "integrations" | "help";

export type SettingsPane = {
  key: SettingsSection;
  label: string;
  // A semibold SF Symbol on a tile of this colour, as macOS 27's sidebar draws them; Profil shows the avatar instead
  icon?: string;
  color?: string;
  managerOnly?: boolean;
};

export const SETTINGS_PROFILE: SettingsPane = {
  key: "profile",
  label: "Profil",
};

export const SETTINGS_GROUPS: SettingsPane[][] = [
  [
    { key: "notifications", label: "Bildirimler", icon: "bell.badge.fill", color: "#ff3b30" },
    { key: "apps", label: "Uygulamalar", icon: "macbook.and.iphone", color: "#007aff" },
  ],
  [
    { key: "organization", label: "Organizasyon", icon: "building.2.fill", color: "#8e8e93", managerOnly: true },
    { key: "users", label: "Kullanıcılar", icon: "person.2.fill", color: "#007aff", managerOnly: true },
    { key: "teams", label: "Takımlar", icon: "person.3.fill", color: "#5856d6", managerOnly: true },
    { key: "billing", label: "Faturalama", icon: "creditcard.fill", color: "#34c759", managerOnly: true },
    { key: "integrations", label: "E-posta ile talep", icon: "envelope.fill", color: "#32ade6" },
  ],
  [{ key: "help", label: "Yardım", icon: "questionmark.bubble.fill", color: "#8e8e93" }],
];

export const settingsPane = (key: SettingsSection) => [SETTINGS_PROFILE, ...SETTINGS_GROUPS.flat()].find((pane) => pane.key === key)!;

// The settings window's open pane; panes open each other through `go`
export type SettingsNavigation = {
  section: Readonly<Ref<SettingsSection>>;
  go: (key: SettingsSection) => void;
};

export const SETTINGS_NAVIGATION: InjectionKey<SettingsNavigation> = Symbol("settings-navigation");

// macOS 27's pop-up button and its Liquid Glass menu, for the settings' pop-ups and person pickers (Nuxt UI Select /
// SelectMenu slots). Each adds its items' own padding.
export const SETTINGS_MENU_UI = {
  trigger:
    "h-6 cursor-pointer gap-1.75 rounded-md bg-transparent py-0 ps-2 pe-7 text-sm text-black/85 shadow-none ring-0 focus-visible:outline-2 focus-visible:outline-blue-500/50",
  // app.config hides a SelectMenu's trailing slot; the chevrons show in it
  trailing: "flex pe-0",
  content:
    "min-w-36 rounded-[0.625rem] bg-[rgb(250_249_247/0.78)] ring-0 shadow-[inset_0_0.5px_0_rgb(255_255_255/0.9),0_0_0_0.5px_rgb(0_0_0/0.14),0_10px_32px_rgb(0_0_0/0.18)] backdrop-blur-xl backdrop-saturate-180",
  group: "p-1.25",
  item: "items-center py-0 text-sm before:inset-0 before:rounded-md data-highlighted:not-data-disabled:text-white data-highlighted:not-data-disabled:before:bg-blue-500",
};
