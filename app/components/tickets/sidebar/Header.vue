<script setup lang="ts">
const ticketCreateOpen = useState<boolean>("ticket-create-open", () => false);

const openTicketModal = () => (ticketCreateOpen.value = true);
const { runtimeLabel } = useDesktopPlatform();
</script>

<template>
  <div class="mb-3.5 flex items-center justify-between gap-2">
    <div class="text-[1.375rem] font-bold">{{ runtimeLabel }}</div>

    <button type="button" class="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-blue-500 hover:bg-blue-600" @click="openTicketModal">
      <UiSystemIcon name="plus" weight="medium" class="size-4 text-white" />
    </button>
  </div>
</template>
