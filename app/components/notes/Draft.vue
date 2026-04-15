<script setup lang="ts">
const { creating, createNote } = useNotes();

const noteColors = ["#d6d6d8", "#fed5d7", "#fdd4e3", "#ffe3cd", "#c3f0de", "#c6eff9", "#c8dafb", "#e2d8fd"];
const pickRandomColor = () => noteColors[Math.floor(Math.random() * noteColors.length)]!;

const draft = useState("notes:draft", () => "");
const draftColor = useState("notes:draftColor", pickRandomColor);
const paletteOpen = useState("notes:draftPaletteOpen", () => false);

const submit = () => {
  const body = draft.value.trim();
  if (!body) return;

  createNote(body, draftColor.value);
  draft.value = "";
  draftColor.value = pickRandomColor();
};
</script>

<template>
  <div class="mb-4 inline-block w-full break-inside-avoid align-top">
    <div class="note-card rounded-lg border border-black/10 p-4 shadow" :style="{ backgroundColor: draftColor }">
      <UTextarea
        v-model="draft"
        autoresize
        variant="none"
        :rows="13"
        placeholder="Not yaz..."
        :ui="{ root: 'min-h-20 w-full resize-none', base: 'p-0 placeholder:text-black/50 font-medium rounded-none' }" />

      <div class="note-actions mt-2 flex items-center justify-between" :class="{ 'is-active': !!draft.trim() || paletteOpen }">
        <UPopover v-model:open="paletteOpen" :ui="{ content: 'rounded-full ring-0 ' }" :content="{ align: 'start' }">
          <UiSystemIcon
            name="paintpalette"
            weight="medium"
            class="size-5.5 cursor-pointer transition hover:text-black"
            :class="{ 'text-black': paletteOpen, 'text-black/40': !paletteOpen }" />

          <template #content>
            <div class="flex flex-wrap gap-1 px-2 py-2">
              <button
                v-for="color in noteColors"
                :key="`draft-${color}`"
                type="button"
                class="size-5 cursor-pointer rounded-full border border-black/10 transition hover:opacity-50"
                :style="{ backgroundColor: color }"
                @click="draftColor = color" />
            </div>
          </template>
        </UPopover>

        <button
          type="button"
          class="note-save cursor-pointer rounded-full px-3 py-1 font-medium text-black/70 hover:bg-black/10 hover:text-black disabled:cursor-default disabled:opacity-50"
          :class="{ 'is-active': !!draft.trim() }"
          :disabled="creating || !draft.trim()"
          @click="submit">
          Kaydet
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.note-card .note-actions {
  opacity: 0;
  pointer-events: none;
  transition: opacity 300ms ease;
}

.note-card:hover .note-actions,
.note-card:focus-within .note-actions,
.note-card .note-actions.is-active {
  opacity: 1;
  pointer-events: auto;
}

.note-save {
  opacity: 0;
  transition: all 150ms ease;
}

.note-save.is-active {
  opacity: 1;
}
</style>
