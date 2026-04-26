<script setup lang="ts">
const ticketCreateOpen = useState<boolean>("ticket-create-open", () => false);

const openTicketModal = () => (ticketCreateOpen.value = true);
const runtimeLabel = useRuntimeLabel();
</script>

<template>
  <div class="mb-3 flex items-center justify-between gap-2">
    <div class="text-[22px] font-semibold tracking-tighter">{{ runtimeLabel }}</div>

    <div class="flex gap-2">
      <button
        type="button"
        class="hover:bg-desert-storm-50 inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition"
        @click="openTicketModal">
        <UiSystemIcon name="plus.circle" weight="medium" class="size-6 text-black" />
      </button>
    </div>
  </div>
</template>
