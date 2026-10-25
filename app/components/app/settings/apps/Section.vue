<script setup lang="ts">
// Every way to run Arty, with this computer's desktop app first in line; the phone apps aren't out yet.
const { platform } = useDesktopPlatform();
const DESKTOP_APPS = [
  { id: "mac", name: "Mac", requires: "macOS 13 ve sonrası · Apple Silicon" },
  { id: "win", name: "Windows", requires: "Windows 10 ve 11" },
] as const;
</script>

<template>
  <section class="space-y-6">
    <header>
      <p class="text-base font-medium">Uygulamalar</p>
      <p class="text-xs text-black/40">Masaüstü uygulaması pencere kapalıyken de bildirim gösterir; aramaları ve mesajları kaçırmazsın.</p>
    </header>

    <div class="divide-y divide-black/10 rounded-lg border border-black/15">
      <div v-for="app in DESKTOP_APPS" :key="app.id" class="flex items-center gap-3 p-3">
        <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-black/5">
          <UIcon name="i-heroicons-computer-desktop" class="size-5 text-black/70" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="flex items-center gap-1.5 text-sm font-medium">
            {{ app.name }}
            <span v-if="platform === app.id" class="rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">Bu bilgisayar</span>
          </p>
          <p class="text-xs text-black/40">{{ app.requires }}</p>
        </div>
        <a
          :href="`/downloads/${app.id}`"
          class="rounded-full px-3.5 py-1.5 text-xs font-semibold"
          :class="platform === app.id ? 'bg-blue-500 text-white hover:bg-blue-600' : 'bg-black/5 hover:bg-black/10'">
          İndir
        </a>
      </div>

      <div class="flex items-center gap-3 p-3">
        <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-black/5">
          <UIcon name="i-heroicons-device-phone-mobile" class="size-5 text-black/70" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="text-sm font-medium">iPhone ve Android</p>
          <p class="text-xs text-black/40">Mobil uygulama yakında</p>
        </div>
        <span class="px-3.5 text-xs font-semibold text-black/40">Yakında</span>
      </div>
    </div>
  </section>
</template>
