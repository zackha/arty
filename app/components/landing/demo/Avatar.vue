<script setup lang="ts">
// Avatar.vue with the sample person's colour; size in px at the page's full scale
const props = withDefaults(defineProps<{ person: LandingPerson; size?: number }>(), { size: 40 });
const who = computed(() => LANDING_PEOPLE[props.person]);
</script>

<template>
  <UiAvatar :name="who.name" :hue="who.hue" class="shrink-0" :style="{ width: `${size / 16}rem`, height: `${size / 16}rem` }" aria-hidden="true" />
</template>
