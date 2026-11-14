<script setup lang="ts">
const { unreadCount } = useMessages();
const pane = useState("pane");

// The open pane shows its icon filled
const PANES = [
  { pane: "tickets", path: "/", label: "Talepler", icon: "archivebox" },
  { pane: "messages", path: "/messages", label: "Mesajlar", icon: "ellipsis.bubble" },
  { pane: "notes", path: "/notes", label: "Notlar", icon: "bookmark" },
] as const;

const go = (item: (typeof PANES)[number]) => {
  pane.value = item.pane;
  void navigateTo(item.path);
};
</script>

<template>
  <!-- WhatsApp's gaps: 4px between buttons, 8px after the second -->
  <div class="grid gap-1">
    <UTooltip v-for="item in PANES" :key="item.pane" :content="{ side: 'right' }" :text="item.label">
      <button type="button" class="rail-button nth-2:mb-1" :aria-current="pane === item.pane ? 'page' : undefined" @click="go(item)">
        <UiSystemIcon :name="pane === item.pane ? `${item.icon}.fill` : item.icon" weight="semibold" class="size-6" />
        <UiCountBadge v-if="item.pane === 'messages'" :count="unreadCount" small class="rail-badge bg-snowy-mint-600" />
      </button>
    </UTooltip>

    <BriefLauncher />
  </div>
</template>
