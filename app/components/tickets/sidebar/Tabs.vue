<script setup lang="ts">
const tab = defineModel<TicketWorkspaceTab | null>("tab", { default: "all" });

const toggle = (value: TicketWorkspaceTab) => {
  tab.value = tab.value === value ? null : value;
};
</script>

<template>
  <div class="flex gap-2">
    <div
      v-for="(item, key) in STATUS_META"
      :key="key"
      class="status-tab button px-2"
      :class="`${item.tab} ${tab === key ? 'is-active' : ''}`"
      @click="toggle(key as TicketWorkspaceTab)">
      <UiSystemIcon :name="item.icon" weight="medium" class="size-4" />
      <span class="tab-label">
        <span class="flex pr-1 pl-1.5">{{ item.label }}</span>
      </span>
    </div>
  </div>
</template>

<style scoped>
.status-tab .tab-label {
  max-width: 0;
  opacity: 0;
  overflow: hidden;
  white-space: nowrap;
  transition:
    max-width 0.25s ease,
    opacity 0.2s ease,
    margin-left 0.25s ease;
}

.status-tab.is-active .tab-label {
  max-width: 120px;
  opacity: 1;
}
</style>
