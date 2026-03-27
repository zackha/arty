<script setup lang="ts">
useSeoMeta({ title: "Notlar" });

const { notes, creating, pending, createNote, updateNote, flushNote, removeNote } = useNotes();
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <div class="flex items-center justify-between border-b border-black/10 px-4 py-3">
      <p class="font-medium">Notes</p>

      <button
        type="button"
        class="cursor-pointer rounded border border-black/10 px-3 py-1.5 text-sm transition hover:bg-black/5 disabled:cursor-default disabled:opacity-50"
        :disabled="creating"
        @click="createNote">
        Yeni
      </button>
    </div>

    <div v-if="pending && !notes?.length" class="p-4 text-sm text-black/50">Yukleniyor...</div>

    <div v-else-if="!notes.length" class="p-4 text-sm text-black/50">Henuz not yok.</div>

    <div v-else class="flex min-h-0 flex-1 flex-col gap-3 overflow-auto p-4">
      <div v-for="note in notes" :key="note.id" class="overflow-hidden rounded-lg border border-black/10">
        <div class="flex items-center justify-between border-b border-black/10 px-3 py-2 text-xs text-black/50">
          <NuxtTime locale="tr-TR" :datetime="note.updated_at" relative />

          <button type="button" class="cursor-pointer transition hover:text-black" @click="removeNote(note.id)">Sil</button>
        </div>

        <UTextarea
          :model-value="note.body"
          autoresize
          variant="none"
          :rows="5"
          :maxrows="16"
          placeholder="Not yaz..."
          :ui="{ base: 'min-h-28 w-full resize-none p-3 text-sm' }"
          @update:model-value="updateNote(note, String($event ?? ''))"
          @blur="flushNote(note)" />
      </div>
    </div>
  </div>
</template>
