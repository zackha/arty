<script setup lang="ts">
const ticketCreateOpen = useState<boolean>("ticket-create-open", () => false);

const openTicketModal = () => (ticketCreateOpen.value = true);
const { runtimeLabel, quickTicketShortcut } = useDesktopPlatform();
</script>

<template>
  <div class="mb-3.5 flex items-center justify-between gap-2">
    <div class="font-['Helvetica_Neue',Helvetica,Arial,sans-serif] text-[1.375rem] font-bold tracking-[-0.02em] text-blue-500">{{ runtimeLabel }}</div>

    <!-- In the desktop app it also says that a ticket can be opened from anywhere, in the quick ticket window. -->
    <UTooltip :disabled="!quickTicketShortcut" :ui="{ content: 'h-auto flex-col items-start gap-0 py-1.5' }">
      <button type="button" class="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-blue-500 hover:bg-blue-600" @click="openTicketModal">
        <UiSystemIcon name="plus" weight="medium" class="size-4 text-white" />
      </button>
      <template #content>
        <span>Yeni talep</span>
        <span class="font-normal text-white/60">Her yerden: {{ quickTicketShortcut }}</span>
      </template>
    </UTooltip>
  </div>
</template>
