<script setup lang="ts">
defineProps<{ build: DesktopBuild }>();
</script>

<template>
  <a class="button" :href="build.href">
    <!-- In the text's own line, so it stands on the baseline at every size; centring it in the button drifts with the scale.
         The apple's body lines up with the letters and its leaf rises above them, which measuring its box hides. -->
    <span class="whitespace-nowrap">
      <span class="mr-[0.65em] inline-block bg-current" :class="build.logoClass" :style="{ mask: `url(${build.logo}) center / contain no-repeat` }" aria-hidden="true" /><slot
        >{{ build.name }} için indir</slot
      >
    </span>
  </a>
</template>
