<template>
  <div class="relative flex flex-col">
    <div v-for="item in 9" :key="item" class="p-2 pt-0">
      <TicketsSidebarCreatingSkeleton />
    </div>
  </div>
</template>
