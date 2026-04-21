<script setup lang="ts">
const previewOpen = ref(false);
const previewImage = ref("");
const previews = new Map<File, string>();
const {
  items,
  maxSize = 1024 * 1024,
  muted = false,
  removable = true,
  variant = "default",
} = defineProps<{ items: any[]; maxSize?: number; muted?: boolean; removable?: boolean; variant?: "default" | "message" }>();

const emit = defineEmits<{
  (e: "remove", payload: { index: number; item: any }): void;
}>();

const isImage = (item: any) => (item?.mime || item?.type || "").startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(item?.name || "");

const imageUrlOf = (item: any) => {
  if (item?.url) return item.url;
  if (!(item instanceof File) || !isImage(item)) return "";

  let url = previews.get(item);
  if (!url) {
    url = URL.createObjectURL(item);
    previews.set(item, url);
  }

  return url;
};

const formatSize = (bytes: number) => {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const openItem = (item: any) => {
  if (isImage(item)) {
    previewImage.value = imageUrlOf(item);
    previewOpen.value = true;
    return;
  }

  if (item?.url) window.open(item.url, "_blank", "noopener,noreferrer");
};

const imageItems = computed(() => items.filter((item) => isImage(item)));
const fileItems = computed(() => items.filter((item) => !isImage(item)));
const imageGridCols = computed(() => (imageItems.value.length === 1 ? "grid-cols-1" : imageItems.value.length === 2 ? "grid-cols-2" : "grid-cols-3"));

onBeforeUnmount(() => {
  for (const url of previews.values()) URL.revokeObjectURL(url);
  previews.clear();
});
</script>

<template>
  <!-- DEFAULT variant: composer pill style -->
  <div v-if="variant === 'default' && items.length" class="flex flex-wrap gap-2" :class="muted ? 'opacity-60' : ''">
    <div
      v-for="(item, index) in items"
      :key="item.id || `${item.name || 'file'}-${item.size || 0}-${index}`"
      class="flex max-w-full min-w-0 cursor-pointer items-center gap-2 rounded-full border border-black/10 bg-white px-1.5 py-1 transition hover:bg-black/5"
      @click="openItem(item)">
      <div
        :is="item?.url || isImage(item) ? 'button' : 'div'"
        :type="item?.url || isImage(item) ? 'button' : undefined"
        class="inline-flex min-w-0 items-center gap-2 truncate text-left">
        <img v-if="isImage(item)" :src="imageUrlOf(item)" :alt="item.name || 'Preview'" class="size-4 shrink-0 rounded-full bg-black/5 object-cover" loading="lazy" />
        <UiSystemIcon v-else name="text.document" weight="medium" class="ml-0.5 size-3.5 shrink-0" />

        <p class="inline-flex min-w-0 items-center gap-1 truncate">
          <span class="block max-w-80 truncate">{{ item.name || "Dosya" }}</span>
          <span v-if="(item.size || 0) > maxSize" class="shrink-0 text-red-600">1MB üstü</span>
        </p>
      </div>

      <button
        v-if="removable"
        type="button"
        class="flex size-3.5 shrink-0 cursor-pointer items-center justify-center rounded-full bg-black/10 transition hover:bg-black/15"
        @click.stop.prevent="emit('remove', { index, item })">
        <UiSystemIcon class="size-2 text-black/40" name="xmark" weight="medium" />
      </button>
    </div>
  </div>

  <!-- MESSAGE variant: professional thumbnail grid + file cards -->
  <div v-else-if="variant === 'message' && items.length" class="my-2 flex flex-col gap-2" :class="muted ? 'opacity-60' : ''">
    <!-- Image grid -->
    <div v-if="imageItems.length" :class="['grid gap-1', imageGridCols]">
      <button
        v-for="(item, index) in imageItems"
        :key="item.id || `img-${index}`"
        type="button"
        class="relative cursor-pointer overflow-hidden rounded-xl border border-black/10 bg-black/5 transition hover:opacity-85 active:scale-[0.98]"
        :class="imageItems.length === 1 ? 'max-h-64' : 'aspect-square'"
        @click="openItem(item)">
        <img
          :src="imageUrlOf(item)"
          :alt="item.name || 'Görsel'"
          class="h-full w-full object-cover"
          :class="imageItems.length === 1 ? 'max-h-64 object-contain' : ''"
          loading="lazy" />
      </button>
    </div>

    <!-- File cards -->
    <div v-if="fileItems.length" class="flex flex-col gap-1.5">
      <button
        v-for="(item, index) in fileItems"
        :key="item.id || `file-${index}`"
        type="button"
        class="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-black/8 bg-white/70 px-3 py-2.5 text-left transition hover:bg-black/5 active:scale-[0.98]"
        @click="openItem(item)">
        <div class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-black/6">
          <UiSystemIcon name="text.document" weight="medium" class="size-4.5 text-black/50" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-semibold text-black/80">{{ item.name || "Dosya" }}</p>
          <p v-if="item.size" class="text-xs text-black/40">{{ formatSize(item.size) }}</p>
        </div>
        <UiSystemIcon name="paperclip" weight="medium" class="size-4.5 shrink-0 text-black/30" />
      </button>
    </div>
  </div>

  <UModal v-model:open="previewOpen" title="Görsel önizleme" description="Ek görselini daha büyük boyutta görüntüleyin" :ui="{ content: 'bg-transparent shadow-none rounded-4xl' }">
    <template #content>
      <div class="relative">
        <div
          class="absolute top-3 right-3 z-10 flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white transition hover:bg-white hover:text-black active:scale-95"
          @click="previewOpen = false">
          <UiSystemIcon name="xmark" weight="medium" class="size-3" />
        </div>

        <img :src="previewImage" alt="Preview" class="max-h-[85vh] w-full object-contain" />
      </div>
    </template>
  </UModal>
</template>
