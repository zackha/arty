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
  <section v-if="ticket?.attachments?.length || files.length" class="flex flex-col space-y-2 border-t border-black/10 py-3">
    <h2 class="font-semibold">Ekler</h2>
    <UiAttachmentList v-if="ticket?.attachments?.length" :items="ticket.attachments" @remove="$emit('remove:uploaded', String(($event.item as any).id))" />
    <UiAttachmentList v-if="files.length" :items="files" muted @remove="$emit('remove:pending', $event.index)" />
    <div v-if="files.length" class="flex w-full justify-end gap-2">
      <button class="button bg-black/40 px-3.5" @click="$emit('clear')">Sil</button>
      <button class="button bg-blue-500 px-3.5" :disabled="oversized" @click="$emit('upload')">Yükle</button>
    </div>
  </section>
</template>
