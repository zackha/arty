<script setup lang="ts">
useSeoMeta({ title: "Notlar" });

const { notes, creating, pending, createNote, updateNote, flushNote, removeNote } = useNotes();

const draft = ref("");

const submitDraft = () => {
  const body = draft.value.trim();
  if (!body) return;
  createNote(body);
  draft.value = "";
};
</script>

<template>
  <div class="flex h-full w-full flex-col">
    <div class="border-b border-black/10 px-4 py-3">
      <p class="font-medium">Notes</p>
    </div>

    <div v-if="pending && !notes?.length" class="p-4 text-sm text-black/50">Yukleniyor...</div>

    <div v-else class="grid grid-cols-2 gap-3 overflow-auto p-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8">
      <div>
        <div class="bg-black/5">
          <UTextarea v-model="draft" autoresize variant="none" :rows="4" :maxrows="16" placeholder="Not yaz..." :ui="{ base: 'min-h-20 w-full resize-none text-sm' }" />

          <div class="mt-2 flex justify-end">
            <button type="button" class="cursor-pointer px-3 py-1.5 disabled:cursor-default disabled:opacity-50" :disabled="creating || !draft.trim()" @click="submitDraft">
              Kapat
            </button>
          </div>
        </div>
      </div>

      <div v-if="!notes.length" class="rounded-md border border-dashed border-black/10 p-2.5 text-sm text-black/50">Henuz not yok.</div>

      <div v-for="note in notes" :key="note.id">
        <div class="rounded-md border border-black/10 p-2.5">
          <div class="mb-2 text-xs text-black/50">
            <NuxtTime locale="tr-TR" :datetime="note.updated_at" relative />
          </div>

          <UTextarea
            :model-value="note.body"
            autoresize
            variant="none"
            :rows="3"
            :maxrows="16"
            placeholder="Not yaz..."
            :ui="{ base: 'min-h-16 w-full resize-none text-sm' }"
            @update:model-value="updateNote(note, String($event ?? ''))"
            @blur="flushNote(note)" />

          <div class="mt-2 flex justify-end">
            <button type="button" class="cursor-pointer text-sm text-black/50" @click="removeNote(note.id)">Sil</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
