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
const ticketCreateAssignee = useState<string>("ticket-create-assignee", () => "");

const settingsOpen = ref(false);
const openSettingsDialog = () => (settingsOpen.value = true);
</script>

<template>
  <aside class="flex shrink-0 flex-col justify-between overflow-hidden p-3">
    <div class="flex min-h-0 flex-1 flex-col gap-3">
      <div class="flex min-h-0 flex-1 flex-col gap-2">
        <AppSidebarNavigation />
        <div class="h-px w-full shrink-0 bg-zinc-800/10"></div>
        <AppSidebarPeopleList class="min-h-0 flex-1 overflow-y-auto" />
      </div>
    </div>

    <div class="space-y-2">
      <AppSidebarDownloadAction />
      <AppSidebarSettingsAction @open="openSettingsDialog" />
    </div>
  </aside>

  <TicketsCreate v-model="ticketCreateOpen" :assigned-to="ticketCreateAssignee" />
  <AppSettingsDialog v-model="settingsOpen" />
</template>
