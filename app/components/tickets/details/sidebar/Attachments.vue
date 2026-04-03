<script setup lang="ts">
defineProps<{
  ticket?: any;
  files: File[];
  oversized: boolean;
}>();

defineEmits<{
  "remove:pending": [index: number];
  clear: [];
  upload: [];
  "remove:uploaded": [id: string];
}>();
</script>

<template>
  <section v-if="ticket?.attachments?.length || files.length" class="flex flex-col border-t border-black/10 py-3">
    <h2 class="mb-2 font-semibold">Ekler</h2>

    <UiAttachmentList
      v-if="ticket?.attachments?.length"
      :items="ticket.attachments"
      :class="files.length ? 'mb-2' : ''"
      @remove="$emit('remove:uploaded', String(($event.item as any).id))" />

    <div v-if="files.length">
      <UiAttachmentList :items="files" muted @remove="$emit('remove:pending', $event.index)" />

      <div class="mt-2 flex w-full justify-end gap-2">
        <button class="underline" @click="$emit('clear')">Temizle</button>
        <button class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500" :disabled="oversized" @click="$emit('upload')">Yükle</button>
      </div>
    </div>
  </section>
</template>
