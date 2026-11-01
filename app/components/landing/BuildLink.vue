<script setup lang="ts">
defineProps<{ build: DesktopBuild }>();
</script>

<template>
  <a class="button" :href="build.href">
    <span class="size-[1em] shrink-0 bg-current" :class="build.logoClass" :style="{ mask: `url(${build.logo}) center / contain no-repeat` }" aria-hidden="true" />
    {{ build.name }} için indir
  </a>
</template>
