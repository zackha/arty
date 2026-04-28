<script setup lang="ts">
const { create } = useNotes();

const randomColor = () => NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)]!;

const draft = useState("notes:draft", () => "");
const color = ref(randomColor());
const paletteOpen = ref(false);
const submitting = ref(false);
const editor = ref<any | null>(null);

const submit = async () => {
  if (submitting.value) return;
  submitting.value = true;
  await create(draft.value, color.value);
  draft.value = "";
  color.value = randomColor();
  submitting.value = false;
};
</script>

<template>
  <div class="mb-4 inline-block w-full break-inside-avoid align-top">
    <div class="note-card rounded-lg border border-black/10 p-4 shadow" :style="{ backgroundColor: color }">
      <LazyUiEditor ref="editor" v-model="draft" content-type="markdown" placeholder="Not yaz..." :ui="{ base: 'min-h-65 max-h-130 overflow-y-auto  font-medium p-0 sm:p-0' }" />

      <div class="note-actions mt-2 flex items-center justify-between" :class="{ 'is-active': !!draft.trim() || paletteOpen }">
        <div class="flex items-center gap-2">
          <UPopover v-model:open="paletteOpen" :ui="{ content: 'rounded-full ring-0 ' }" :content="{ align: 'start' }">
            <UiSystemIcon
              name="paintpalette"
              weight="medium"
              class="size-5.5 cursor-pointer transition hover:text-black"
              :class="{ 'text-black': paletteOpen, 'text-black/40': !paletteOpen }" />

            <template #content>
              <div class="flex flex-wrap gap-1 px-2 py-2">
                <button
                  v-for="c in NOTE_COLORS"
                  :key="`draft-${c}`"
                  type="button"
                  class="size-5 cursor-pointer rounded-full border border-black/10 transition hover:opacity-50"
                  :style="{ backgroundColor: c }"
                  @click="color = c" />
              </div>
            </template>
          </UPopover>
          <button
            type="button"
            :class="['inline-flex cursor-pointer rounded-lg p-1.5 transition hover:text-black', editor?.isTaskListActive ? 'bg-black/5 text-black' : 'text-black/40']"
            title="Görev listesi"
            @mousedown.prevent
            @click="editor?.toggleTaskList?.()">
            <UIcon name="i-lucide-list-checks" class="size-4.5" />
          </button>
        </div>

        <button
          type="button"
          class="note-save cursor-pointer rounded-full px-3 py-1 font-medium text-black/70 hover:bg-black/10 hover:text-black disabled:cursor-default disabled:opacity-50"
          :class="{ 'is-active': !!draft.trim() }"
          :disabled="submitting || !draft.trim()"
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
