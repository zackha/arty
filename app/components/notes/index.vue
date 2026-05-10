<script setup lang="ts">
useAppTitle("Notlar");

const { notes, useList } = useNotes();
const { pending } = useList();
</script>

<template>
  <div class="flex h-full min-h-0 w-full flex-col">
    <Transition name="page" mode="out-in">
      <div v-if="pending && !notes.length" key="loading" class="flex min-h-0 flex-1 items-center justify-center p-4">
        <UiSpinner class="size-5 text-black/40" />
      </div>
      <div v-else key="notes" class="min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-4">
        <div class="columns-2 gap-4 md:columns-3 lg:columns-4 xl:columns-5 2xl:columns-6">
          <NotesDraft />
          <NotesList />
        </div>
      </div>
    </Transition>
  </div>
</template>
