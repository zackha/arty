<script setup lang="ts">
const { notes } = useNotes();

const lockLeavingNoteSize = (element: Element) => {
  if (!(element instanceof HTMLElement)) return;

  element.style.width = `${element.offsetWidth}px`;
  element.style.height = `${element.offsetHeight}px`;
};
</script>

<template>
  <TransitionGroup name="note-list" tag="div" @before-leave="lockLeavingNoteSize">
    <div v-for="note in notes" :key="note.key || note.id" class="mb-4 inline-block w-full break-inside-avoid align-top">
      <NotesCard :note="note" />
    </div>
  </TransitionGroup>
</template>
