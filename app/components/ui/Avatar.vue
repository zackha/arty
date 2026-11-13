<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    // A person: their photo and name come from the row. Groups, logos and previews pass path or src and a name instead.
    user?: Person | null;
    path?: string | null;
    src?: string | null;
    alt?: string | null;
    name?: string | null;
    bucket?: StorageBucket;
    status?: PresenceStatus | null;
    // A fixed colour instead of the one picked from the name (the landing's sample people)
    hue?: AvatarHue | null;
  }>(),
  {
    user: null,
    path: null,
    src: null,
    alt: null,
    name: null,
    bucket: "user-avatars",
    status: null,
    hue: null,
  },
);

const { getPublicUrl } = useFileStorage();

const departed = computed(() => Boolean(props.user?.deactivated_at));
const resolvedName = computed(() => props.name ?? personName(props.user));
const resolvedAlt = computed(() => props.alt ?? resolvedName.value);
const resolvedSrc = computed(() => (departed.value ? "" : props.src || getPublicUrl(props.bucket, props.path ?? props.user?.avatar_path)));
const fallback = computed(() => avatarFallback(resolvedName.value || resolvedAlt.value, props.hue ?? undefined));
const statusColors: Record<PresenceStatus, string> = { active: "bg-emerald-500", call: "bg-violet-500", idle: "bg-orange-400" };
const attrs = useAttrs();
const resolvedChip = computed(() => {
  if (!props.status) return false;
  const small = ["3xs", "2xs", "xs", "sm"].includes(String(attrs.size));
  // z-10 keeps the dot above the frame's ::after outline. On large avatars, centre it on the circle's edge.
  const base = `${statusColors[props.status]} z-10${small ? "" : " right-0.5 bottom-0.5 h-4 min-w-4 ring-2"}`;
  return { color: "success" as const, inset: true, size: small ? ("md" as const) : ("3xl" as const), position: "bottom-right" as const, ui: { base } };
});
// Without a name (still loading, or a form not filled in yet) the neutral root shows, as it does behind a photo
const resolvedUi = computed(() => (departed.value ? DEPARTED_AVATAR.ui : { root: AVATAR_UI.root, fallback: fallback.value.text ? AVATAR_UI.fallback : "hidden" }));
</script>

<template>
  <UAvatar
    :src="resolvedSrc"
    :alt="resolvedAlt"
    :icon="departed ? DEPARTED_AVATAR.icon : undefined"
    :text="fallback.text"
    :chip="resolvedChip"
    :style="fallback.style"
    :ui="resolvedUi" />
</template>
