<script setup lang="ts">
// What's new in Arty: the GitHub releases as a timeline, newest first, fetched again each time the sheet opens.
const open = defineModel<boolean>({ required: true });

const { data: releases, pending, refresh } = useFetch<GitHubRelease[]>("/api/releases");

watch(open, (isOpen) => {
  if (isOpen) void refresh();
});
</script>

<template>
  <AppSettingsSharedSheet v-model:open="open" title="Sürüm notları">
    <template v-if="releases?.[0]?.published_at" #description>
      <NuxtTime :datetime="releases[0].published_at" locale="tr-TR" relative numeric="always" />
      güncellendi
    </template>

    <div v-if="!releases?.length && pending" class="flex h-40 items-center justify-center">
      <UiSpinner class="size-4 text-black/40" />
    </div>

    <div v-else-if="releases?.length" class="pt-1">
      <article v-for="(release, index) in releases" :key="release.tag_name" class="relative pl-6">
        <div class="absolute left-0 mt-1 flex h-full w-3 justify-center">
          <span class="mt-0.75 size-2.5 shrink-0 rounded-full bg-blue-500" />
          <span v-if="index < releases.length - 1" class="absolute top-5 bottom-0 border-r border-dashed border-black/15" />
        </div>

        <div class="pb-5">
          <NuxtTime v-if="release.published_at" :datetime="release.published_at" locale="tr-TR" year="numeric" month="long" day="2-digit" class="font-semibold" />
          <p class="text-black/50">{{ release.name || release.tag_name }}</p>
          <div class="release-body mt-2 overflow-x-auto wrap-break-word text-black/60" v-html="releaseHtml(release.body)" />
        </div>
      </article>
    </div>

    <template #actions>
      <button type="button" class="push-button push-button-default" @click="open = false">Bitti</button>
    </template>
  </AppSettingsSharedSheet>
</template>

<style scoped>
.release-body :deep(a),
.release-body :deep(h5) {
  display: none;
  font-size: 0;
}

.release-body :deep(h3) {
  font-weight: 600;
  color: rgb(0 0 0 / 0.85);
}

.release-body :deep(ul) {
  margin-block: 0.375rem;
  padding-left: 1.25rem;
  list-style: disc;
}
</style>
