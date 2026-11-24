<script setup lang="ts">
// Every way to run Arty, this computer's desktop app marked and its download the default button; the phone apps aren't
// out yet.
const { platform } = useDesktopPlatform();
const APPS = [
  { id: "mac", name: "Mac", icon: "laptopcomputer", requires: "macOS 13 ve sonrası · Apple Silicon", available: true },
  { id: "win", name: "Windows", icon: "desktopcomputer", requires: "Windows 10 ve 11", available: true },
  { id: "mobile", name: "iPhone ve Android", icon: "iphone", requires: "Mobil uygulama", available: false },
] as const;
</script>

<template>
  <AppSettingsSharedPane>
    <AppSettingsSharedSummary title="Arty uygulamaları" description="Masaüstü uygulaması pencere kapalıyken de bildirim gösterir; aramaları ve mesajları kaçırmazsın." />

    <AppSettingsSharedGroup>
      <AppSettingsSharedRow v-for="app in APPS" :key="app.id" :label="app.name" :description="app.requires" size="tall">
        <template #icon>
          <span class="grid size-8 shrink-0 place-items-center squircle-lg bg-white text-black/70 shadow-[0_0_0_0.5px_rgb(0_0_0/0.1),0_1px_2px_rgb(0_0_0/0.06)]">
            <UiSystemIcon :name="app.icon" weight="medium" class="size-5" />
          </span>
        </template>
        <template v-if="platform === app.id" #label>
          {{ app.name }}
          <span class="ml-1.5 rounded-full bg-black/[0.055] px-1.5 text-[0.6875rem]/4 font-semibold text-black/50">Bu bilgisayar</span>
        </template>

        <a v-if="app.available" :href="`/downloads/${app.id}`" class="push-button" :class="platform === app.id && 'push-button-default'">İndir</a>
        <span v-else class="text-black/50">Yakında</span>
      </AppSettingsSharedRow>
    </AppSettingsSharedGroup>
  </AppSettingsSharedPane>
</template>
