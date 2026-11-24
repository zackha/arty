<script setup lang="ts">
// Arty itself: the version running, what's new in it, and two ways to write to us.
const appVersion = useRuntimeConfig().public.version;

const releaseNotesOpen = ref(false);

const LINKS = [
  {
    href: "mailto:destek@arty.so?subject=Arty%20İletişim",
    label: "İletişim",
    description: "Destek ve genel sorular için bize yaz",
    icon: "envelope.fill",
    color: "#007aff",
  },
  {
    href: "mailto:destek@arty.so?subject=Arty%20Geri%20Bildirim&body=Geri%20bildiriminizi%20buraya%20yazabilirsiniz.",
    label: "Geri bildirim",
    description: "Öneri ve düşüncelerini bizimle paylaş",
    icon: "bubble.left.fill",
    color: "#34c759",
  },
] as const;
</script>

<template>
  <AppSettingsSharedPane>
    <AppSettingsSharedHero title="Arty" :description="`Sürüm ${appVersion}`">
      <template #media>
        <img src="/ios-icon.png" alt="" class="size-24 squircle-[1.40625rem]" />
      </template>
    </AppSettingsSharedHero>

    <AppSettingsSharedGroup :footer="`© ${new Date().getFullYear()} Arty.so`">
      <AppSettingsSharedRow as="button" accessory="chevron" label="Sürüm notları" description="Arty'nin son güncellemeleri" @click="releaseNotesOpen = true">
        <template #icon>
          <AppSettingsSharedTile icon="sparkles" color="#af52de" />
        </template>
      </AppSettingsSharedRow>
      <AppSettingsSharedRow v-for="link in LINKS" :key="link.label" as="a" :href="link.href" accessory="external" :label="link.label" :description="link.description">
        <template #icon>
          <AppSettingsSharedTile :icon="link.icon" :color="link.color" />
        </template>
      </AppSettingsSharedRow>
    </AppSettingsSharedGroup>

    <AppSettingsHelpReleaseNotesDialog v-model="releaseNotesOpen" />
  </AppSettingsSharedPane>
</template>
