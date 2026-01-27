<!-- app/layouts/app.vue -->
<script setup lang="ts">
const { data } = useLazyFetch("/api/me");

const ticketCreateOpen = useState<boolean>("ticket-create-open", () => false);
const ticketCreatedAt = useState<number>("ticket-created-at", () => 0);
const onTicketCreated = () => {
  ticketCreatedAt.value = Date.now();
};
</script>

<template>
  <div class="flex bg-black/5 h-screen">
    <!-- Sidebar -->
    <AppSidebar :data="data" />

    <!-- Main -->
    <main class="flex min-w-0 flex-1 flex-col">
      <TicketCreateModal :open="ticketCreateOpen" @update:open="ticketCreateOpen = $event" @created="onTicketCreated" />
      <section class="flex-1 ml-0 m-3 border border-black/10 shadow-xs rounded-2xl bg-[#f2f2f2]">
        <slot />
      </section>
    </main>
  </div>
</template>
