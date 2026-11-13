// UAvatar's slots. The root stays neutral behind a photo, while it loads or when there is no name; the colour belongs
// to the initials. Their size follows the avatar's own width (a container), so any size class keeps them in proportion.
// The ::after rule is drawn above the photo, which would cover an inset shadow on the root.
export const AVATAR_UI = {
  root: "relative @container bg-black/5 after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-rule",
  fallback:
    "flex size-full items-center justify-center rounded-[inherit] bg-linear-to-b from-(--avatar-top) to-(--avatar-bottom) text-(color:--avatar-text) text-[length:calc(38cqw+2px)] leading-none font-semibold",
};

// Someone who has left the organization: a white ghost on grey in place of their photo and initials, sized like the
// initials by the avatar's width.
export const DEPARTED_AVATAR = {
  icon: "i-solar-ghost-bold",
  ui: { root: `${AVATAR_UI.root} bg-linear-to-b from-zinc-300 to-zinc-400`, icon: "size-[56cqw] text-white" },
};

// A name's initials and the colours AVATAR_UI reads, set on the avatar's root: for UiAvatar and the editor's mention
// menu, which draws UAvatar itself. The palette is the one the mobile app and emails share.
export const avatarFallback = (name: string, hue = avatarHue(name)) => {
  const { top, bottom, text } = AVATAR_COLORS[hue];
  return { text: avatarInitials(name), style: { "--avatar-top": top, "--avatar-bottom": bottom, "--avatar-text": text } };
};
