<script setup lang="ts">
defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    path?: string | null;
    src?: string | null;
    alt?: string | null;
    name?: string | null;
    bucket?: string;
    ui?: AvatarUi;
  }>(),
  {
    path: null,
    src: null,
    alt: null,
    name: null,
    bucket: "user-avatars",
    ui: () => ({}),
  },
);

const attrs = useAttrs();
const { avatarUrl, avatarUi } = useAvatar();

const resolvedAlt = computed(() => props.alt ?? props.name ?? "");
const resolvedSrc = computed(() => props.src || avatarUrl(props.path, props.bucket));
const resolvedUi = computed(() => avatarUi(props.name || resolvedAlt.value, props.ui));
</script>

<template>
  <UAvatar v-bind="attrs" :src="resolvedSrc" :alt="resolvedAlt" :ui="resolvedUi" />
</template>
