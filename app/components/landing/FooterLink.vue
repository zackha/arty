<script setup lang="ts">
defineProps<{ link: LandingFooterItem }>();
</script>

<template>
  <NuxtLink :to="link.to" :external="link.server" :target="link.newTab ? '_blank' : undefined">
    {{ link.label }}<span v-if="link.newTab" class="ml-[0.25em] text-[0.75em]" aria-hidden="true">↗</span>
  </NuxtLink>
</template>
