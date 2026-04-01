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

<style scoped>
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
