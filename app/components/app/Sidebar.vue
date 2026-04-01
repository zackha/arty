<script setup lang="ts">
defineProps<{
  data?: {
    first_name?: string;
    last_name?: string;
    avatar_path?: string | null;
    description?: string | null;
    role?: string;
  };
}>();

const ticketCreateOpen = useState<boolean>("ticket-create-open", () => false);

const settingsOpen = ref(false);
const profileOpen = ref(false);

const openTicketDialog = () => (ticketCreateOpen.value = true);
const openSettingsDialog = () => (settingsOpen.value = true);
const openProfileDialog = () => (profileOpen.value = true);
</script>

<template>
  <aside class="flex shrink-0 flex-col justify-between p-3">
    <div class="flex flex-col gap-3">
      <div class="space-y-2">
        <AppSidebarNavigation />
        <div class="h-px w-full bg-zinc-800/10"></div>
        <AppSidebarPeopleList @open-ticket="openTicketDialog" />
      </div>
    </div>

    <div class="space-y-2">
      <AppSidebarSettingsAction :visible="data?.role === 'manager'" @open="openSettingsDialog" />
      <AppSidebarProfileMenu :data="data" @open-profile="openProfileDialog" />
    </div>
  </aside>

  <TicketsCreateDialog v-model="ticketCreateOpen" />
  <AppSettingsDialog v-model="settingsOpen" />
  <AppProfileDialog v-model="profileOpen" />
</template>
