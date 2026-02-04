<!-- app/layouts/app.vue -->
<script setup lang="ts">
const { data } = useLazyFetch("/api/me");

const ticketCreateOpen = useState<boolean>("ticket-create-open", () => false);
const settingsOpen = useState<boolean>("settings-open", () => false);
const profileOpen = useState<boolean>("profile-open", () => false);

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
      <AppSettingsModal :open="settingsOpen" @update:open="settingsOpen = $event" />
      <AppProfileModal :open="profileOpen" @update:open="profileOpen = $event" />
      <slot />
    </main>
  </div>
</template>
