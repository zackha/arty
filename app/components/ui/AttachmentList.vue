<script setup lang="ts">
// `media`: pictures as a chat shows them, as WhatsApp does: 240px wide, no frame, and downloaded from the viewer
const { items, removable = false, media = false } = defineProps<{ items: Attachment[]; removable?: boolean; media?: boolean }>();

const emit = defineEmits<{ remove: [item: Attachment] }>();

const images = computed(() => items.filter(isImageAttachment));
const files = computed(() => items.filter((item) => !isImageAttachment(item)));
const viewing = ref<number | null>(null);
</script>

<template>
  <div class="flex flex-col gap-2">
    <div
      v-if="images.length"
      :class="
        media
          ? ['w-60 overflow-hidden rounded-md', images.length > 1 && 'grid grid-cols-2 gap-0.75']
          : images.length === 1
            ? 'w-fit max-w-full'
            : ['grid gap-1', images.length === 2 ? 'grid-cols-2' : 'grid-cols-3']
      ">
      <div
        v-for="(item, index) in images"
        :key="item.id ?? index"
        class="group relative overflow-hidden bg-black/5"
        :class="[!media && 'rounded-xl border border-black/10', images.length > 1 && 'aspect-square']">
        <button type="button" class="block size-full cursor-pointer disabled:cursor-default" :disabled="!item.path" :aria-label="item.name" @click="viewing = index">
          <img
            :src="item.url ?? undefined"
            :alt="item.name"
            loading="lazy"
            class="size-full"
            :class="[
              images.length > 1 ? 'object-cover' : media ? 'max-h-84.5 w-full object-cover' : 'max-h-72 w-auto object-contain',
              item.path ? 'hover:brightness-90' : 'brightness-60',
            ]" />
        </button>

        <UiSpinner v-if="!item.path" class="absolute inset-0 m-auto size-4 text-white" />
        <button
          v-else-if="removable"
          type="button"
          :aria-label="`${item.name} sil`"
          class="absolute top-1.5 right-1.5 flex size-7 cursor-pointer items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600"
          @click="emit('remove', item)">
          <UiSystemIcon name="xmark" weight="medium" class="size-2.5" />
        </button>
        <button
          v-else-if="!media"
          type="button"
          :aria-label="`${item.name} indir`"
          class="absolute top-1.5 right-1.5 flex size-7 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-black focus-visible:opacity-100"
          @click="downloadAttachment(item)">
          <UiSystemIcon name="arrow.down.to.line" weight="medium" class="size-3.5" />
        </button>
      </div>
    </div>

    <div v-if="files.length" class="flex flex-col gap-1.5">
      <div
        v-for="(item, index) in files"
        :key="item.id ?? index"
        class="flex items-center gap-1 rounded-xl border border-black/8 bg-white p-1.5 hover:bg-gray-50"
        :class="!item.path && 'opacity-65'">
        <button
          type="button"
          class="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left disabled:cursor-default"
          :disabled="!item.path"
          @click="openAttachmentFile(item)">
          <UiAttachmentIcon :name="item.name" class="size-9" />
          <span class="min-w-0">
            <span class="block truncate text-xs font-medium text-black/80">{{ item.name }}</span>
            <span class="block text-[0.625rem] text-black/40">{{ attachmentExtension(item.name) }} · {{ formatFileSize(item.size) }}</span>
          </span>
        </button>

        <UiSpinner v-if="!item.path" class="m-2 size-4 shrink-0 text-black/30" />
        <button
          v-else-if="removable"
          type="button"
          :aria-label="`${item.name} sil`"
          class="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-red-500 hover:bg-red-50"
          @click="emit('remove', item)">
          <UiSystemIcon name="xmark" weight="medium" class="size-3" />
        </button>
        <button
          v-else
          type="button"
          :aria-label="`${item.name} indir`"
          class="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-black/60 hover:bg-black/5 hover:text-black"
          @click="downloadAttachment(item)">
          <UiSystemIcon name="arrow.down.to.line" weight="medium" class="size-4" />
        </button>
      </div>
    </div>

    <UiAttachmentViewer v-model="viewing" :items="images" />
  </div>
</template>
