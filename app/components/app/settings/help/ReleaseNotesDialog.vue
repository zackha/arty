<script setup lang="ts">
import MarkdownIt from "markdown-it";

const props = defineProps<{
  modelValue: boolean;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
}>();

const markdown = new MarkdownIt({ breaks: true, linkify: true });
const { data: releases, pending, refresh } = useFetch<GitHubRelease[]>("/api/releases");

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) void refresh();
  },
);

const renderBody = (body?: string | null) => markdown.render(body || "");
</script>

<template>
  <UModal :open="modelValue" title="Sürüm notları" description="Son yayınlanan değişiklikleri ve güncellemeleri inceleyin" @update:open="emit('update:modelValue', $event)">
    <template #content>
      <section class="flex h-[50vh] flex-col">
        <header class="bg-desert-storm-50 shrink-0 border-b border-black/10 p-5">
          <div class="flex items-center justify-between gap-3">
            <div class="space-y-1">
              <p class="font-semibold">Sürüm notları</p>
              <p class="text-black/45">
                <template v-if="releases?.[0]?.published_at">
                  <NuxtTime :datetime="releases[0].published_at" locale="tr-TR" relative numeric="always" />
                  güncellendi
                </template>
              </p>
            </div>

            <button
              type="button"
              class="inline-flex size-9 items-center justify-center rounded-xl transition hover:bg-black/5"
              aria-label="Sürüm notlarını kapat"
              @click="emit('update:modelValue', false)">
              <UIcon name="i-akar-icons-cross" class="size-4" />
            </button>
          </div>
        </header>

        <div class="min-h-0 flex-1 overflow-y-auto">
          <div v-if="!releases?.length && pending" class="flex h-full items-center justify-center">
            <UiSpinner class="size-4 text-black/40" />
          </div>

          <div v-else-if="releases?.length" class="px-4 py-5">
            <article v-for="(release, index) in releases" :key="release.tag_name" class="relative pl-6">
              <div class="absolute left-0 mt-1 flex h-full w-8 justify-center">
                <span class="mt-1 size-3 shrink-0 rounded-full bg-black"></span>
                <span v-if="index < releases.length - 1" class="absolute top-6 bottom-0 border-r border-dashed border-black/20"></span>
              </div>

              <div>
                <div class="px-5 pb-5">
                  <NuxtTime v-if="release.published_at" :datetime="release.published_at" locale="tr-TR" year="numeric" month="long" day="2-digit" class="font-semibold" />
                  <p class="text-black/50">{{ release.name || release.tag_name }}</p>
                </div>

                <div class="release-body overflow-x-auto pb-5 wrap-break-word text-black/50" v-html="renderBody(release.body)"></div>
              </div>
            </article>
          </div>
        </div>
      </section>
    </template>
  </UModal>
</template>

<style scoped>
.release-body :deep(a),
.release-body :deep(h5) {
  display: none;
  font-size: 0;
}

.release-body :deep(h3) {
  font-weight: 600;
}

.release-body :deep(ul) {
  margin-top: 0.5rem;
  margin-bottom: 0.5rem;
  padding-left: 2.5rem;
}
</style>
