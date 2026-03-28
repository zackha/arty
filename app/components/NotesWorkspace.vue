<script setup lang="ts">
useSeoMeta({ title: "Notlar" });

const { notes, creating, useNotesList, createNote, updateNote, flushNote, setNoteColor, removeNote } = useNotes();
const notesList = useNotesList();

const noteColors = ["#d6d6d8", "#fed5d7", "#fdd4e3", "#ffe3cd", "#c3f0de", "#c6eff9", "#c8dafb", "#e2d8fd"];
const pickRandomColor = () => noteColors[Math.floor(Math.random() * noteColors.length)]!;

const draft = useState("notes:draft", () => "");
const draftColor = useState("notes:draftColor", pickRandomColor);
const draftPaletteOpen = useState("notes:draftPaletteOpen", () => false);
const notePaletteOpen = useState<Record<string, boolean>>("notes:paletteOpen", () => ({}));

const lockLeavingNoteSize = (element: Element) => {
  if (!(element instanceof HTMLElement)) return;

  element.style.width = `${element.offsetWidth}px`;
  element.style.height = `${element.offsetHeight}px`;
};

const submitDraft = () => {
  const body = draft.value.trim();
  if (!body) return;
  createNote(body, draftColor.value);
  draft.value = "";
  draftColor.value = pickRandomColor();
};
</script>

<template>
  <div class="flex h-full min-h-0 w-full flex-col">
    <Transition name="page" mode="out-in">
      <div v-if="notesList.pending.value && !notes?.length" key="loading" class="flex min-h-0 flex-1 items-center justify-center p-4">
        <AppSpinner class="size-5 text-black/40" />
      </div>

      <div v-else key="notes" class="min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-4">
        <div class="columns-2 gap-4 md:columns-3 lg:columns-4 xl:columns-5 2xl:columns-6">
          <div class="mb-4 inline-block w-full break-inside-avoid align-top">
            <div class="note-card rounded-lg border border-black/10 p-4 shadow" :style="{ backgroundColor: draftColor }">
              <UTextarea
                v-model="draft"
                autoresize
                variant="none"
                :rows="13"
                placeholder="Not yaz..."
                :ui="{ root: 'min-h-20 w-full resize-none', base: 'p-0 placeholder:text-black/50 font-medium rounded-none' }" />

              <div class="note-actions mt-2 flex items-center justify-between" :class="{ 'is-active': !!draft.trim() || draftPaletteOpen }">
                <UPopover v-model:open="draftPaletteOpen" :ui="{ content: 'rounded-full ring-0 ' }" :content="{ align: 'start' }">
                  <SfIcon
                    name="paintpalette"
                    weight="medium"
                    class="size-5.5 cursor-pointer transition hover:text-black"
                    :class="{ 'text-black': draftPaletteOpen, 'text-black/40': !draftPaletteOpen }" />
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
                  @click="submitDraft">
                  Kaydet
                </button>
              </div>
            </div>
          </div>

          <TransitionGroup name="note-list" tag="div" @before-leave="lockLeavingNoteSize">
            <div v-for="note in notes" :key="note.key || note.id" class="mb-4 inline-block w-full break-inside-avoid align-top">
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

                <div class="note-actions mt-2 flex items-center justify-between select-none" :class="{ 'is-active': !!notePaletteOpen[note.id] }">
                  <NuxtTime
                    locale="tr-TR"
                    :datetime="note.updated_at"
                    relative
                    class="text-black/40 transition-opacity duration-200"
                    :class="Date.now() - new Date(note.updated_at).getTime() < 5000 ? 'opacity-0' : 'opacity-100'" />
                  <div class="flex gap-2">
                    <UPopover
                      arrow
                      v-model:open="notePaletteOpen[note.id]"
                      :ui="{ content: 'rounded-full ring-0', arrow: 'stroke-0' }"
                      :content="{ side: 'bottom', sideOffset: 0 }">
                      <SfIcon
                        name="paintpalette"
                        weight="medium"
                        class="size-5.5 cursor-pointer transition hover:text-black"
                        :class="{ 'text-black': notePaletteOpen[note.id], 'text-black/40': !notePaletteOpen[note.id] }" />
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

                    <button type="button" class="inline-flex cursor-pointer text-sm text-black/40 transition hover:text-black" @click="removeNote(note.id)">
                      <SfIcon name="trash" weight="medium" class="size-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </TransitionGroup>
        </div>
      </div>
    </Transition>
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

.note-list-enter-active,
.note-list-leave-active {
  will-change: opacity, transform, filter;
}

.note-list-move {
  transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
}

.note-list-enter-active {
  transition:
    opacity 320ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 320ms cubic-bezier(0.22, 1, 0.36, 1),
    filter 320ms cubic-bezier(0.22, 1, 0.36, 1);
}

.note-list-leave-active {
  position: absolute;
  pointer-events: none;
  transform-origin: top center;
  transition:
    opacity 160ms ease,
    transform 160ms ease,
    filter 160ms ease;
}

.note-list-enter-from {
  opacity: 0;
  filter: blur(6px);
  transform: translateY(14px) scale(0.96);
}

.note-list-leave-to {
  opacity: 0;
  filter: blur(2px);
  transform: translateY(-8px) scale(0.985);
}

.note-list-enter-to,
.note-list-leave-from {
  opacity: 1;
  filter: blur(0);
  transform: translateY(0) scale(1);
}
</style>
