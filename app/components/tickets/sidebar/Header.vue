<script setup lang="ts">
const ticketCreateOpen = useState<boolean>("ticket-create-open", () => false);

const { runtimeLabel, quickTicketShortcut } = useDesktopPlatform();
</script>

<template>
  <!-- In the desktop app it also says that a ticket can be opened from anywhere, in the quick ticket window. -->
  <UiListHead :title="runtimeLabel" class="mb-3.5" @add="ticketCreateOpen = true">
    <template v-if="quickTicketShortcut" #tooltip>
      <span>Yeni talep</span>
      <span class="font-normal text-white/60">Her yerden: {{ quickTicketShortcut }}</span>
    </template>
  </UiListHead>
</template>
