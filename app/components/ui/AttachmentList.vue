<script setup lang="ts">
const previewOpen = ref(false);
const previewImage = ref("");
const previews = new Map<File, string>();
const { items, maxSize = 1024 * 1024, muted = false, removable = true } = defineProps<{ items: any[]; maxSize?: number; muted?: boolean; removable?: boolean }>();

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

const openItem = (item: any) => {
  if (isImage(item)) {
    previewImage.value = imageUrlOf(item);
    previewOpen.value = true;
    return;
  }

  if (item?.url) window.open(item.url, "_blank", "noopener,noreferrer");
};

onBeforeUnmount(() => {
  for (const url of previews.values()) URL.revokeObjectURL(url);
  previews.clear();
});
</script>

<template>
  <div v-if="items.length" class="flex flex-wrap gap-2" :class="muted ? 'opacity-60' : ''">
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
