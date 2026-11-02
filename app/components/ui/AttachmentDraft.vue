<script setup lang="ts">
const files = defineModel<File[]>({ required: true });

const previews = new Map<File, string>();
const previewOf = (file: File) => {
  let url = previews.get(file);
  if (!url) {
    url = URL.createObjectURL(file);
    previews.set(file, url);
  }
  return url;
};

onBeforeUnmount(() => {
  for (const url of previews.values()) URL.revokeObjectURL(url);
  previews.clear();
});

const imageFiles = computed(() => files.value.filter(isImageAttachment));
const images = computed<Attachment[]>(() => imageFiles.value.map((file) => ({ path: "", name: file.name, size: file.size, mime: file.type, url: previewOf(file) })));
const viewing = ref<number | null>(null);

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
  () => files.value.length,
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
  <div v-if="files.length" class="relative">
    <div v-if="showLeft" class="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-linear-to-r from-white to-transparent" />
    <div v-if="showRight" class="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-linear-to-l from-white to-transparent" />
    <div ref="scrollEl" class="cursor-grab overflow-x-auto select-none" @scroll="updateGradients" @mousedown="onMouseDown" @click.capture="onClickCapture">
      <div class="flex gap-2 pt-3">
        <div v-for="(item, index) in files" :key="`${item.name}-${item.size}-${index}`" class="group relative shrink-0" :class="{ 'pl-3': index === 0 }">
          <button
            type="button"
            :aria-label="`${item.name} kaldır`"
            class="absolute -top-1.5 -right-1.5 z-10 flex size-4.5 cursor-pointer items-center justify-center rounded-full bg-black opacity-0 transition group-hover:opacity-100 hover:bg-black/70 focus-visible:opacity-100"
            @click.stop.prevent="files = files.filter((_, i) => i !== index)">
            <UiSystemIcon class="size-2 text-white" name="xmark" weight="medium" />
          </button>

          <button
            v-if="isImageAttachment(item)"
            type="button"
            class="block size-12.5 cursor-pointer overflow-hidden rounded-xl border border-black/10 transition hover:border-black/20 hover:brightness-90"
            @click="viewing = imageFiles.indexOf(item)">
            <img :src="previewOf(item)" :alt="item.name" class="h-full w-full object-cover" loading="lazy" />
          </button>

          <div v-else class="flex max-w-72 overflow-hidden rounded-xl border border-black/10 bg-white p-1.5 text-left">
            <UiAttachmentIcon :name="item.name" class="size-9" />
            <div class="flex min-w-0 flex-col justify-center px-2">
              <p class="truncate text-[11px] leading-tight font-medium text-black/80">{{ item.name }}</p>
              <p class="text-[10px] text-black/40">{{ attachmentExtension(item.name) }} · {{ formatFileSize(item.size) }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <UiAttachmentViewer v-model="viewing" :items="images" />
  </div>
</template>
