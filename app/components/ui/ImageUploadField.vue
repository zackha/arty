<script setup lang="ts">
import { toast } from "vue-sonner";

const props = withDefaults(
  defineProps<{
    previewUrl?: string;
    previewAlt?: string;
    accept?: string;
    maxSize?: number;
    selectLabel?: string;
    removeLabel?: string;
    showRemove?: boolean;
  }>(),
  {
    previewUrl: "",
    previewAlt: "Preview",
    accept: "image/jpeg,image/png,image/webp,image/gif",
    maxSize: 5 * 1024 * 1024,
    selectLabel: "Gorsel sec",
    removeLabel: "Gorseli kaldir",
    showRemove: true,
  },
);

const emit = defineEmits<{
  (e: "remove"): void;
  (e: "select", file: File): void;
}>();

const inputRef = ref<HTMLInputElement | null>(null);

const openPicker = () => inputRef.value?.click();

const formatSize = (bytes: number) => {
  const sizeInMb = bytes / (1024 * 1024);
  return `${sizeInMb % 1 === 0 ? sizeInMb.toFixed(0) : sizeInMb.toFixed(1)} MB`;
};

const onFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  target.value = "";

  if (!file) return;

  const acceptedTypes = props.accept
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  if (acceptedTypes.length && !acceptedTypes.includes(file.type)) {
    toast.error("Lütfen desteklenen bir görsel formatı seçin.");
    return;
  }

  if (file.size > props.maxSize) {
    toast.error(`Görsel boyutu en fazla ${formatSize(props.maxSize)} olabilir.`);
    return;
  }

  emit("select", file);
};
</script>

<template>
  <div class="relative inline-flex">
    <slot name="preview">
      <div class="flex size-24 items-center justify-center overflow-hidden rounded-2xl border border-black/10 bg-black/5">
        <img v-if="previewUrl" :src="previewUrl" :alt="previewAlt" class="size-full object-cover" />
        <UIcon v-else name="i-akar-icons-image" class="size-5 text-black/30" />
      </div>
    </slot>

    <input ref="inputRef" type="file" :accept="accept" class="hidden" @change="onFileChange" />

    <div class="absolute right-0 bottom-0">
      <UPopover :content="{ side: 'bottom', align: 'start' }" :ui="{ content: 'rounded-xl ring-0 shadow-lg border border-black/10 bg-white p-1' }">
        <button type="button" class="inline-flex cursor-pointer rounded-full bg-white p-1.5 shadow-md">
          <UIcon name="i-akar-icons-pencil" class="size-3.5" />
        </button>

        <template #content="{ close }">
          <div class="flex min-w-40 flex-col">
            <button
              type="button"
              class="flex items-center gap-2 rounded-lg px-2.5 py-2 transition hover:bg-black/5"
              @click="
                openPicker();
                close();
              ">
              <UIcon name="i-akar-icons-camera" class="size-3" />
              <span>{{ selectLabel }}</span>
            </button>

            <button
              v-if="showRemove && previewUrl"
              type="button"
              class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-red-600 transition hover:bg-red-50"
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
