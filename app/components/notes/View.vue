<script setup lang="ts">
useSeoMeta({ title: "Notlar" });

const { notes, useNotesList } = useNotes();
const notesList = useNotesList();
</script>

<template>
  <div class="flex h-full min-h-0 w-full flex-col">
    <Transition name="page" mode="out-in">
      <NotesLoadingState v-if="notesList.pending.value && !notes.length" key="loading" />
      <NotesBoard v-else key="notes" />
    </Transition>
  </div>
</template>
