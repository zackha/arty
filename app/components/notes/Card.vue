<script setup lang="ts">
const props = defineProps<{
  note: StickyNote;
}>();

const { update, persist, setColor, remove } = useNotes();

const paletteOpen = ref(false);
const editor = ref<any | null>(null);

onBeforeUnmount(() => persist(props.note));
</script>

<template>
  <div class="note-card rounded-lg border border-black/10 p-4 shadow" :style="{ backgroundColor: note.color }">
    <LazyUiEditor
      ref="editor"
      :model-value="note.body"
      content-type="markdown"
      placeholder="Not yaz..."
      :ui="{ base: 'min-h-65 max-h-130 overflow-y-auto  font-medium p-0 sm:p-0' }"
      @update:model-value="update(note, String($event ?? ''))" />

    <div class="note-actions mt-2 flex items-center justify-between select-none" :class="{ 'is-active': paletteOpen }">
      <NuxtTime
        locale="tr-TR"
        :datetime="note.updated_at"
        relative
        class="text-black/40 transition-opacity duration-200"
        :class="Date.now() - new Date(note.updated_at).getTime() < 5000 ? 'opacity-0' : 'opacity-100'" />

      <div class="flex items-center justify-center gap-2">
        <button
          type="button"
          :class="['inline-flex cursor-pointer rounded-lg p-1.5 transition hover:text-black', editor?.isTaskListActive ? 'bg-black/5 text-black' : 'text-black/40']"
          title="Görev listesi"
          @mousedown.prevent
          @click="editor?.toggleTaskList?.()">
          <UIcon name="i-lucide-list-checks" class="size-4.5" />
        </button>

        <UPopover arrow v-model:open="paletteOpen" :ui="{ content: 'rounded-full ring-0', arrow: 'stroke-0' }" :content="{ side: 'bottom', sideOffset: 0 }">
          <UiSystemIcon
            name="paintpalette"
            weight="medium"
            class="mr-1 size-5.5 cursor-pointer transition hover:text-black"
            :class="{ 'text-black': paletteOpen, 'text-black/40': !paletteOpen }" />

          <template #content>
            <div class="flex flex-wrap gap-1 px-2 py-2">
              <button
                v-for="color in NOTE_COLORS"
                :key="`${note.id}-${color}`"
                type="button"
                class="size-5 cursor-pointer rounded-full border border-black/10 transition hover:opacity-50"
                :style="{ backgroundColor: color }"
                @click="setColor(note, color)" />
            </div>
          </template>
        </UPopover>

        <button type="button" class="inline-flex cursor-pointer text-black/40 transition hover:text-black" @click="remove(note.id)">
          <UiSystemIcon name="trash" weight="medium" class="size-4.5" />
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
