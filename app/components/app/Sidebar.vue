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

// ⌘, (Ctrl+, on Windows), the standard settings shortcut on the Mac
defineShortcuts({ "meta_,": openSettingsDialog });
</script>

<template>
  <!-- WhatsApp's rail: 64px wide, the buttons from 10px down to 8px off the bottom, a rule 12px under the pages and 13px over the people -->
  <aside class="flex shrink-0 flex-col gap-1 overflow-hidden px-3 pt-2.5 pb-2">
    <div class="flex min-h-0 flex-1 flex-col">
      <AppSidebarNavigation />
      <div class="mt-3 mb-3.25 h-px shrink-0 bg-[#dedcda]" />
      <AppSidebarPeopleList class="min-h-0 flex-1" />
    </div>

    <AppSidebarSettingsAction @open="openSettingsDialog" />
  </aside>

  <TicketsCreate v-model="ticketCreateOpen" :assigned-to="ticketCreateAssignee" />
  <AppSettingsDialog v-model="settingsOpen" />
</template>
