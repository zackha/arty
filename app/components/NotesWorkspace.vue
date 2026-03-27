<script setup lang="ts">
useSeoMeta({ title: "Notlar" });

const { notes, creating, pending, createNote, saveNote, updateNote, flushNote, removeNote } = useNotes();

const noteColors = ["#FEF3C7", "#FCE7F3", "#DBEAFE", "#DCFCE7", "#FDE68A", "#E9D5FF", "#FED7AA", "#CCFBF1"];
const pickRandomColor = () => noteColors[Math.floor(Math.random() * noteColors.length)] || "#FEF3C7";

const draft = ref("");
const draftColor = ref(pickRandomColor());

const submitDraft = () => {
  const body = draft.value.trim();
  if (!body) return;
  createNote(body, draftColor.value);
  draft.value = "";
  draftColor.value = pickRandomColor();
};
</script>

<template>
  <div class="flex h-full w-full flex-col">
    <div class="border-b border-black/10 px-4 py-3">
      <p class="font-medium">Notes</p>
    </div>

    <div v-if="pending && !notes?.length" class="p-4 text-sm text-black/50">Yukleniyor...</div>

    <div v-else class="columns-2 gap-3 overflow-auto p-3 md:columns-3 lg:columns-4 xl:columns-6 2xl:columns-8">
      <div class="mb-3 inline-block w-full break-inside-avoid align-top">
        <div class="rounded-md p-2.5" :style="{ backgroundColor: draftColor }">
          <UTextarea v-model="draft" autoresize variant="none" :rows="4" :maxrows="16" placeholder="Not yaz..." :ui="{ base: 'min-h-20 w-full resize-none text-sm' }" />

          <div class="mt-2 flex flex-wrap gap-1">
            <button
              v-for="color in noteColors"
              :key="`draft-${color}`"
              type="button"
              class="size-4 cursor-pointer rounded-full border border-black/10"
              :style="{ backgroundColor: color }"
              @click="draftColor = color" />
          </div>

          <div class="mt-2 flex justify-end">
            <button type="button" class="cursor-pointer px-3 py-1.5 disabled:cursor-default disabled:opacity-50" :disabled="creating || !draft.trim()" @click="submitDraft">
              Kapat
            </button>
          </div>
        </div>
      </div>

      <div v-if="!notes.length" class="mb-3 inline-block w-full break-inside-avoid rounded-md border border-dashed border-black/10 p-2.5 align-top text-sm text-black/50">
        Henuz not yok.
      </div>

      <div v-for="note in notes" :key="note.id" class="mb-3 inline-block w-full break-inside-avoid align-top">
        <div class="rounded-md border border-black/10 p-2.5" :style="{ backgroundColor: note.color }">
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

          <div class="mt-2 flex flex-wrap gap-1">
            <button
              v-for="color in noteColors"
              :key="`${note.id}-${color}`"
              type="button"
              class="size-4 cursor-pointer rounded-full border border-black/10"
              :style="{ backgroundColor: color }"
              @click="
                note.color = color;
                saveNote(note);
              " />
          </div>

          <div class="mt-2 flex justify-end">
            <button type="button" class="cursor-pointer text-sm text-black/50" @click="removeNote(note.id)">Sil</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
