<script setup lang="ts">
withDefaults(
  defineProps<{
    previewUrl?: string;
    previewAlt?: string;
    selectLabel?: string;
    removeLabel?: string;
    // WhatsApp's group icon: the whole round preview opens the menu, an image glyph and the select label over it; shown until
    // an image is picked, then only on hover.
    overlay?: boolean;
    // A smaller pencil badge for a small preview (about 50px), where the standard one would cover half of it; nudged out
    // so its centre sits on the circle's edge
    small?: boolean;
  }>(),
  {
    previewUrl: "",
    previewAlt: "Preview",
    selectLabel: "Gorsel sec",
    removeLabel: "Gorseli kaldir",
  },
);

const emit = defineEmits<{
  (e: "remove"): void;
  (e: "select", file: File): void;
}>();

const inputRef = ref<HTMLInputElement | null>(null);

const openPicker = () => inputRef.value?.click();

const onFileChange = async (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  target.value = "";

  if (!file) return;

  if (!IMAGE_TYPES.includes(file.type)) {
    push.error("Lütfen desteklenen bir görsel formatı seçin.");
    return;
  }

  if (file.size > MAX_IMAGE_SIZE) {
    push.error(`Görsel boyutu en fazla ${MAX_IMAGE_SIZE / (1024 * 1024)} MB olabilir.`);
    return;
  }

  // What the preview shows is what gets uploaded
  try {
    emit("select", await squareImage(file));
  } catch {
    push.error("Görsel okunamadı, başka bir görsel deneyin.");
  }
};
</script>

<template>
  <div class="relative inline-flex">
    <slot name="preview">
      <div class="flex size-24 items-center justify-center overflow-hidden rounded-2xl bg-black/5">
        <img v-if="previewUrl" :src="previewUrl" :alt="previewAlt" class="size-full object-cover" />
        <UIcon v-else name="i-akar-icons-image" class="size-5 text-black/30" />
      </div>
    </slot>

    <input ref="inputRef" type="file" :accept="IMAGE_TYPES.join(',')" class="hidden" @change="onFileChange" />

    <div :class="overlay ? 'absolute inset-0' : 'absolute right-0 bottom-0'">
      <UPopover :content="{ side: 'bottom', align: overlay ? 'center' : 'start' }" :ui="{ content: 'shadow-lg border border-black/10 p-1' }">
        <button
          v-if="overlay"
          type="button"
          class="flex size-full cursor-pointer flex-col items-center justify-center gap-1 rounded-full bg-black/50 px-7 text-[0.8125rem]/4 text-white"
          :class="previewUrl && 'opacity-0 hover:opacity-100 focus-visible:opacity-100'">
          <UiSystemIcon name="photo.fill" weight="medium" class="size-5.25" />
          {{ selectLabel }}
        </button>
        <button
          v-else
          type="button"
          class="inline-flex cursor-pointer rounded-full bg-white"
          :class="small ? 'translate-x-0.5 translate-y-0.5 p-1 shadow-sm' : 'p-1.5 shadow-md'"
          :aria-label="selectLabel">
          <UIcon name="i-akar-icons-pencil" :class="small ? 'size-3' : 'size-3.5'" />
        </button>

        <template #content="{ close }">
          <div class="flex min-w-40 flex-col">
            <button
              type="button"
              class="flex items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-black/5"
              @click="
                openPicker();
                close();
              ">
              <UIcon name="i-akar-icons-camera" class="size-3" />
              <span>{{ selectLabel }}</span>
            </button>

            <button
              v-if="previewUrl"
              type="button"
              class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-red-600 hover:bg-red-50"
              @click="
                emit('remove');
                close();
              ">
              <UIcon name="i-akar-icons-trash-can" class="size-3" />
              <span>{{ removeLabel }}</span>
            </button>
          </div>
        </template>
      </UPopover>
    </div>
  </div>
</template>
