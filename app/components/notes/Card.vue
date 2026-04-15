<script setup lang="ts">
defineProps<{
  note: StickyNote;
}>();

const { updateNote, flushNote, setNoteColor, removeNote } = useNotes();

const noteColors = ["#d6d6d8", "#fed5d7", "#fdd4e3", "#ffe3cd", "#c3f0de", "#c6eff9", "#c8dafb", "#e2d8fd"];
const paletteOpen = ref(false);
</script>

<template>
  <div class="note-card rounded-lg border border-black/10 p-4 shadow" :style="{ backgroundColor: note.color }">
    <UTextarea
      :model-value="note.body"
      autoresize
      variant="none"
      :rows="1"
      placeholder="Not yaz..."
      :ui="{ root: 'w-full resize-none', base: 'p-0 placeholder:text-black/50 font-medium rounded-none' }"
      @update:model-value="updateNote(note, String($event ?? ''))"
      @blur="flushNote(note)" />

    <div class="note-actions mt-2 flex items-center justify-between select-none" :class="{ 'is-active': paletteOpen }">
      <NuxtTime
        locale="tr-TR"
        :datetime="note.updated_at"
        relative
        class="text-black/40 transition-opacity duration-200"
        :class="Date.now() - new Date(note.updated_at).getTime() < 5000 ? 'opacity-0' : 'opacity-100'" />

      <div class="flex gap-2">
        <UPopover arrow v-model:open="paletteOpen" :ui="{ content: 'rounded-full ring-0', arrow: 'stroke-0' }" :content="{ side: 'bottom', sideOffset: 0 }">
          <UiSystemIcon
            name="paintpalette"
            weight="medium"
            class="size-5.5 cursor-pointer transition hover:text-black"
            :class="{ 'text-black': paletteOpen, 'text-black/40': !paletteOpen }" />

          <template #content>
            <div class="flex flex-wrap gap-1 px-2 py-2">
              <button
                v-for="color in noteColors"
                :key="`${note.id}-${color}`"
                type="button"
                class="size-5 cursor-pointer rounded-full border border-black/10 transition hover:opacity-50"
                :style="{ backgroundColor: color }"
                @click="setNoteColor(note, color)" />
            </div>
          </template>
        </UPopover>

        <button type="button" class="inline-flex cursor-pointer text-black/40 transition hover:text-black" @click="removeNote(note.id)">
          <UiSystemIcon name="trash" weight="medium" class="size-5" />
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
</style>
