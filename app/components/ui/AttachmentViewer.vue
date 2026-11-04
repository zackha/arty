<script setup lang="ts">
const index = defineModel<number | null>({ required: true });
const { items } = defineProps<{ items: Attachment[] }>();

const { titleStrip } = useDesktopPlatform();

const item = computed(() => (index.value === null ? null : items[index.value]));
const { name: uploader } = useWorkspaceUser(() => item.value?.uploader_id ?? "");
const isSvg = computed(() => /svg/i.test(item.value?.mime || item.value?.name || ""));

const close = () => (index.value = null);
const step = (by: number) => {
  if (index.value !== null) index.value = (index.value + by + items.length) % items.length;
};

// On the window: a click on the image moves focus out of the viewer's own elements.
const onKey = (e: KeyboardEvent) => {
  if (index.value === null) return;
  if (e.key === "ArrowLeft") step(-1);
  if (e.key === "ArrowRight") step(1);
};
onMounted(() => window.addEventListener("keydown", onKey));
onBeforeUnmount(() => window.removeEventListener("keydown", onKey));

// The file on show can disappear while open: a refresh, or someone removing it.
watch(item, (shown) => {
  if (!shown) close();
});

const showThumb = (el: unknown) => (el as HTMLElement | null)?.scrollIntoView({ block: "nearest", inline: "nearest" });
</script>

<template>
  <!-- Stops under the desktop app's title strip, so the window buttons stay clear of the viewer's own -->
  <UModal
    :open="Boolean(item)"
    fullscreen
    title="Görsel önizleme"
    description="Ek görselini daha büyük boyutta görüntüleyin"
    :ui="{ content: 'bg-transparent' }"
    @update:open="close">
    <template #content>
      <div v-if="item" class="flex min-h-0 flex-1 flex-col bg-black/90 text-white" :style="{ marginTop: `${titleStrip}px` }">
        <header class="flex items-center justify-between gap-4 px-4 py-3">
          <div class="min-w-0">
            <p class="truncate text-[0.8125rem] font-medium">{{ item.name }}</p>
            <p class="flex items-center gap-1.5 truncate text-[0.6875rem] text-white/60 [&>*+*]:before:mr-1.5 [&>*+*]:before:content-['·']">
              <span v-if="items.length > 1">{{ index! + 1 }} / {{ items.length }}</span>
              <span v-if="item.size">{{ formatFileSize(item.size) }}</span>
              <span v-if="uploader">{{ uploader }}</span>
              <NuxtTime v-if="item.created_at" locale="tr-TR" :datetime="item.created_at" relative />
            </p>
          </div>

          <div class="flex shrink-0 items-center gap-2">
            <button
              v-if="item.path"
              type="button"
              class="flex h-8.5 cursor-pointer items-center gap-2 rounded-full bg-white px-3.5 font-medium text-black hover:bg-zinc-200"
              @click="downloadAttachment(item)">
              <UiSystemIcon name="arrow.down.to.line" weight="medium" class="size-3.5" />
              İndir
            </button>
            <button type="button" aria-label="Kapat" class="flex size-8.5 cursor-pointer items-center justify-center rounded-full bg-white/12 hover:bg-white/24" @click="close">
              <UiSystemIcon name="xmark" weight="medium" class="size-3" />
            </button>
          </div>
        </header>

        <div class="relative flex min-h-0 flex-1 items-center justify-center px-16" @click.self="close">
          <button
            v-if="items.length > 1"
            type="button"
            aria-label="Önceki görsel"
            class="absolute left-3 flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/12 hover:bg-white/24"
            @click="step(-1)">
            <UiSystemIcon name="chevron.left" weight="bold" class="size-3.5" />
          </button>

          <img :src="item.url ?? undefined" :alt="item.name" class="max-h-full max-w-full rounded-xl object-contain" :class="isSvg && 'size-full'" />

          <button
            v-if="items.length > 1"
            type="button"
            aria-label="Sonraki görsel"
            class="absolute right-3 flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/12 hover:bg-white/24"
            @click="step(1)">
            <UiSystemIcon name="chevron.right" weight="bold" class="size-3.5" />
          </button>
        </div>

        <footer v-if="items.length > 1" class="flex shrink-0 scroll-px-4 gap-1.5 overflow-x-auto px-4 py-3">
          <button
            v-for="(thumb, i) in items"
            :key="i"
            :ref="i === index ? showThumb : undefined"
            type="button"
            :aria-label="thumb.name"
            :aria-current="i === index"
            class="size-12 shrink-0 cursor-pointer overflow-hidden rounded-lg first:ml-auto last:mr-auto"
            :class="i === index ? 'outline-2 outline-offset-1 outline-white' : 'opacity-50 hover:opacity-80'"
            @click="index = i">
            <img :src="thumb.url ?? undefined" alt="" class="size-full object-cover" />
          </button>
        </footer>
      </div>
    </template>
  </UModal>
</template>
