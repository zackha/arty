<script setup lang="ts">
// Avatar.vue with the sample person's colour; size in px at the page's full scale
const props = withDefaults(defineProps<{ person: LandingPerson; size?: number }>(), { size: 40 });
const who = computed(() => LANDING_PEOPLE[props.person]);
</script>

<template>
  <UiAvatar
    :name="who.name"
    class="shrink-0"
    :style="{ width: `${size / 16}rem`, height: `${size / 16}rem`, '--avatar-text': `${Math.round(size * 0.42) / 16}rem` }"
    :ui="{ root: who.bg, fallback: `${who.text} text-(length:--avatar-text)` }"
    aria-hidden="true" />
</template>
