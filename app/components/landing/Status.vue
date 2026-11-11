<script setup lang="ts">
// A ticket's status as the detail shows it, in its chip; here it opens no menu.
defineProps<{ status: TicketStatus }>();
</script>

<template>
  <span :class="TICKET_CHIP">
    <UiSystemIcon :name="STATUS_META[status].icon" weight="medium" class="size-4" :class="STATUS_META[status].tone" />
    {{ STATUS_META[status].label }}
  </span>
</template>
