<script setup lang="ts">
const previewOpen = ref(false);
const previewImage = ref("");
const previews = new Map<File, string>();
const {
  items,
  muted = false,
  removable = true,
  variant = "default",
  modal = false,
} = defineProps<{ items: any[]; muted?: boolean; removable?: boolean; variant?: "default" | "message"; modal?: boolean }>();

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

const previewSvg = ref(false);

const openItem = (item: any) => {
  if (isImage(item)) {
    previewImage.value = imageUrlOf(item);
    previewSvg.value = /svg/i.test(item?.mime || item?.type || item?.name || item?.url || "");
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

const scrollEl = useTemplateRef<HTMLElement>("scrollEl");
let startX = 0,
  scrollLeft = 0,
  dragged = false;

const showLeft = ref(false);
const showRight = ref(false);
const updateGradients = () => {
  if (!scrollEl.value) return;
  const { scrollLeft, scrollWidth, clientWidth } = scrollEl.value;
  showLeft.value = scrollLeft > 1;
  showRight.value = scrollLeft + clientWidth < scrollWidth - 1;
};
onMounted(() => nextTick(updateGradients));
watch(
  () => items.length,
  () => nextTick(updateGradients),
);

const onMouseDown = (e: MouseEvent) => {
  startX = e.pageX;
  scrollLeft = scrollEl.value!.scrollLeft;
  dragged = false;

  const onMove = (e: MouseEvent) => {
    const dx = e.pageX - startX;
    if (Math.abs(dx) > 5) dragged = true;
    if (dragged) {
      scrollEl.value!.scrollLeft = scrollLeft - dx;
      scrollEl.value!.style.cursor = "grabbing";
    }
  };

  const onUp = () => {
    scrollEl.value!.style.cursor = "";
    window.removeEventListener("mousemove", onMove);
    window.removeEventListener("mouseup", onUp);
  };

  window.addEventListener("mousemove", onMove);
  window.addEventListener("mouseup", onUp);
};

const onClickCapture = (e: MouseEvent) => {
  if (dragged) e.stopPropagation();
};
</script>

<template>
  <!-- DEFAULT variant: iOS-style attachment cards -->
  <div v-if="variant === 'default' && items.length" class="relative" :class="muted ? 'opacity-60' : ''">
    <div v-if="showLeft" class="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-linear-to-r from-white to-transparent" />
    <div v-if="showRight" class="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-linear-to-l from-white to-transparent" />
    <div ref="scrollEl" class="cursor-grab overflow-x-auto select-none" @scroll="updateGradients" @mousedown="onMouseDown" @click.capture="onClickCapture">
      <div class="flex gap-2" :class="modal ? 'pt-3' : 'pt-1.5'">
        <div
          v-for="(item, index) in items"
          :key="item.id || `${item.name || 'file'}-${item.size || 0}-${index}`"
          class="group relative shrink-0"
          :class="modal && { 'pl-3': index === 0 }">
          <button
            v-if="removable"
            type="button"
            class="absolute -top-1.5 -right-1.5 z-10 flex size-4.5 cursor-pointer items-center justify-center rounded-full bg-black opacity-0 transition group-hover:opacity-100 hover:bg-black/70"
            @click.stop.prevent="emit('remove', { index, item })">
            <UiSystemIcon class="size-2 text-white" name="xmark" weight="medium" />
          </button>

          <button
            v-if="isImage(item)"
            type="button"
            class="block size-12.5 cursor-pointer overflow-hidden rounded-xl border border-black/10 transition hover:border-black/20 hover:brightness-90"
            @click="openItem(item)">
            <img :src="imageUrlOf(item)" :alt="item.name || 'Preview'" class="h-full w-full object-cover" loading="lazy" />
          </button>

          <button
            v-else
            type="button"
            class="flex max-w-72 cursor-pointer overflow-hidden rounded-xl border border-black/10 bg-white p-1.5 text-left transition hover:border-black/20 hover:bg-gray-50"
            @click="openItem(item)">
            <div class="flex shrink-0 items-center justify-center">
              <div class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-red-500 ring-1 ring-red-600 ring-inset">
                <UiSystemIcon name="text.document" weight="medium" class="size-5 text-white" />
              </div>
            </div>
            <div class="flex min-w-0 flex-col justify-center px-2">
              <p class="truncate text-[11px] leading-tight font-semibold text-black/80">{{ item.name || "Dosya" }}</p>
              <p class="text-[10px] text-black/40 uppercase">{{ (item.name || "").split(".").pop()?.toUpperCase() || "DOSYA" }}</p>
            </div>
          </button>
        </div>
      </div>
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
        :class="imageItems.length === 1 ? 'max-h-96' : 'aspect-square'"
        @click="openItem(item)">
        <img
          :src="imageUrlOf(item)"
          :alt="item.name || 'Görsel'"
          class="h-full w-full object-cover"
          :class="imageItems.length === 1 ? 'max-h-96 object-contain' : ''"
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

  <UModal
    v-model:open="previewOpen"
    title="Görsel önizleme"
    description="Ek görselini daha büyük boyutta görüntüleyin"
    :ui="{ content: 'bg-transparent shadow-none rounded-4xl w-fit max-w-4xl' }">
    <template #content>
      <div class="relative">
        <div
          class="absolute top-3 right-3 z-10 flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white transition hover:bg-white hover:text-black active:scale-95"
          @click="previewOpen = false">
          <UiSystemIcon name="xmark" weight="medium" class="size-3" />
        </div>

        <img :src="previewImage" alt="Preview" :class="previewSvg ? 'block max-h-[90vh] w-full' : 'mx-auto block max-h-[90vh] max-w-full'" />
      </div>
    </template>
  </UModal>
</template>
