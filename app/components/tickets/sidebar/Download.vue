<script setup lang="ts">
const { platform, isElectron } = useDesktopPlatform();
const dismissed = useCookie<boolean>("arty-download-dismissed", { default: () => false, maxAge: 60 * 60 * 24 * 365 });
</script>

<template>
  <div v-if="platform && !isElectron && !dismissed" class="group relative shrink-0 border-t border-black/8">
    <a :href="`/downloads/${platform}`" class="flex items-center justify-center gap-2.5 p-3.5 text-base font-medium text-blue-500">
      <img src="/ios-icon.png" alt="" aria-hidden="true" class="size-7 select-none" />
      <span>Arty'yi {{ platform === "win" ? "Windows" : "Mac" }} için indir</span>
    </a>
    <button
      type="button"
      aria-label="Kapat"
      class="absolute top-1/2 right-3 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-black/60 opacity-0 group-hover:opacity-100 hover:bg-black/10 hover:text-black"
      @click="dismissed = true">
      <UiSystemIcon name="xmark" weight="medium" class="size-3.5" />
    </button>
  </div>
</template>
