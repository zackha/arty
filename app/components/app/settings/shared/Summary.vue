<script setup lang="ts">
// What a pane is for, in the box macOS 27 opens a pane with: the pane's own tile, a title, a line or two about it.
defineProps<{ title: string; description: string }>();

const navigation = inject(SETTINGS_NAVIGATION)!;
const pane = computed(() => settingsPane(navigation.section.value));
</script>

<template>
  <AppSettingsSharedGroup>
    <div class="flex items-start gap-2.75 py-3 pr-3.5 pl-2.5">
      <AppSettingsSharedTile :icon="pane.icon!" :color="pane.color!" large />
      <div>
        <p>{{ title }}</p>
        <p class="mt-0.5 text-[0.8125rem] text-black/50">{{ description }}</p>
      </div>
    </div>
  </AppSettingsSharedGroup>
</template>
