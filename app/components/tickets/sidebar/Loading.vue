<template>
  <div class="relative flex flex-col">
    <div v-for="item in 7" :key="item" class="border-desert-storm-100 border-t px-4 py-5 pe-4.5 last:border-b">
      <TicketsSidebarCreatingSkeleton />
    </div>
  </div>
</template>
