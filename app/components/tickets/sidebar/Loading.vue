<script setup lang="ts">
// Skeleton rows: a screenful while the list loads, or a couple under it while the next page does
withDefaults(defineProps<{ rows?: number }>(), { rows: 9 });
</script>

<template>
  <div class="relative flex flex-col">
    <div v-for="item in rows" :key="item" class="p-2 pt-0">
      <TicketsSidebarCreatingSkeleton />
    </div>
  </div>
</template>
