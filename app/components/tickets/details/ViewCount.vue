<script setup lang="ts">
const props = defineProps<{
  views: TicketView[];
  since: string;
  userMap?: Record<string, any>;
  hideCount?: boolean;
}>();

const filteredViews = computed(() => props.views.filter((v) => v.viewed_at >= props.since));
</script>

<template>
  <UPopover v-if="filteredViews.length" arrow :content="{ align: 'center', side: 'bottom', sideOffset: 8 }" :ui="{ content: 'rounded-xl shadow-card ring-0 overflow-hidden' }">
    <span class="inline-flex cursor-pointer items-center gap-1 text-xs text-black/30 transition-colors hover:text-black/50">
      <UIcon name="i-akar-icons-eye" class="size-3.5" />
      <span v-if="!hideCount">{{ filteredViews.length }}</span>
    </span>

    <template #content>
      <div class="min-w-48 space-y-0.5 p-1.5">
        <div v-if="!filteredViews.length" class="px-2.5 py-1.5 text-xs text-black/30">Henüz görüntülenmedi</div>

        <div v-for="view in filteredViews" :key="view.user_id" class="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5">
          <UiAvatar
            size="3xs"
            :path="userMap?.[view.user_id]?.avatar_path"
            :name="`${userMap?.[view.user_id]?.first_name ?? ''} ${userMap?.[view.user_id]?.last_name ?? ''}`.trim()" />

          <p class="truncate text-xs font-medium">{{ userMap?.[view.user_id]?.first_name }} {{ userMap?.[view.user_id]?.last_name }}</p>
          <p class="text-xs text-black/40"><NuxtTime locale="tr-TR" :datetime="view.viewed_at" relative /></p>
        </div>
      </div>
    </template>
  </UPopover>
</template>
