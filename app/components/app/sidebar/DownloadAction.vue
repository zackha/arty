<script setup lang="ts">
// Web only: a lasting way to the desktop app, also after the ticket list's banner is closed.
const { platform, isElectron } = useDesktopPlatform();
const label = computed(() => `Arty'yi ${platform === "win" ? "Windows" : "Mac"} için indir`);
</script>

<template>
  <UTooltip v-if="platform && !isElectron" :content="{ side: 'right' }" :text="label">
    <a :href="`/downloads/${platform}`" :aria-label="label" class="flex w-full items-center justify-center rounded-xl p-2 text-black/60 hover:bg-zinc-800/10">
      <UiSystemIcon name="arrow.down.circle" weight="medium" class="size-6" />
    </a>
  </UTooltip>
</template>
