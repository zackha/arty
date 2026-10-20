<script setup lang="ts">
const avatarPalettes = [
  ["bg-rose-300", "text-rose-700"],
  ["bg-orange-300", "text-orange-700"],
  ["bg-yellow-300", "text-yellow-700"],
  ["bg-lime-300", "text-lime-700"],
  ["bg-emerald-300", "text-emerald-700"],
  ["bg-cyan-300", "text-cyan-700"],
  ["bg-sky-300", "text-sky-700"],
  ["bg-blue-300", "text-blue-700"],
  ["bg-indigo-300", "text-indigo-700"],
  ["bg-violet-300", "text-violet-700"],
  ["bg-fuchsia-300", "text-fuchsia-700"],
  ["bg-zinc-300", "text-zinc-700"],
  ["bg-stone-300", "text-stone-700"],
] as const;

const cx = (...classes: Array<string | null | undefined>) => classes.filter(Boolean).join(" ");

const props = withDefaults(
  defineProps<{
    path?: string | null;
    src?: string | null;
    alt?: string | null;
    name?: string | null;
    bucket?: string;
    chip?: boolean | Record<string, any>;
    status?: PresenceStatus | null;
    ui?: AvatarUi;
  }>(),
  {
    path: null,
    src: null,
    alt: null,
    name: null,
    bucket: "user-avatars",
    chip: false,
    status: null,
    ui: () => ({}),
  },
);

const supabase = useSupabaseClient();
const avatarFrameClass = "avatar-frame";

const resolvedAlt = computed(() => props.alt ?? props.name ?? "");
const resolvedSrc = computed(() => props.src || (props.path ? supabase.storage.from(props.bucket).getPublicUrl(props.path).data.publicUrl : ""));
const defaultChip = { color: "success" as const, inset: true, size: "3xl" as const };
const statusColors: Record<PresenceStatus, string> = { active: "bg-emerald-500", call: "bg-violet-500", idle: "bg-orange-400" };
const attrs = useAttrs();
const resolvedChip = computed(() => {
  if (props.status) {
    const small = ["3xs", "2xs", "xs", "sm"].includes(String(attrs.size));
    // z-10 keeps the dot above the frame's ::after outline. On large avatars, centre it on the circle's edge.
    const base = cx(statusColors[props.status], "z-10", small ? null : "right-0.5 bottom-0.5 h-4 min-w-4 ring-2");
    return { ...defaultChip, size: small ? ("md" as const) : ("3xl" as const), position: "bottom-right" as const, ui: { base } };
  }
  if (!props.chip) return false;
  if (props.chip === true) return defaultChip;
  return { ...defaultChip, ...props.chip };
});
const resolvedUi = computed(() => {
  const seed = (props.name || resolvedAlt.value).trim() || "?";
  const [root, fallback] = avatarPalettes[Array.from(seed).reduce((sum, char) => sum + char.charCodeAt(0), 0) % avatarPalettes.length]!;

  return {
    ...props.ui,
    root: cx(root, avatarFrameClass, props.ui.root),
    fallback: cx(fallback, props.ui.fallback),
  } satisfies AvatarUi;
});
</script>

<template>
  <UAvatar :src="resolvedSrc" :alt="resolvedAlt" :chip="resolvedChip" :ui="resolvedUi" />
</template>

<style scoped>
.avatar-frame {
  position: relative;
}

.avatar-frame::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.1);
  pointer-events: none;
}
</style>
