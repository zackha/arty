<script setup lang="ts">
useAppTitle("Notlar");

const { notes, fetchNotes } = useNotes();
const { pending } = fetchNotes();
</script>

<template>
  <div class="flex h-full min-h-0 w-full flex-col">
    <Transition name="page" mode="out-in">
      <NotesLoading v-if="pending && !notes.length" key="loading" />
      <NotesBoard v-else key="notes" />
    </Transition>
  </div>
</template>
