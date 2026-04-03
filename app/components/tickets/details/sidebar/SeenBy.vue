<script setup lang="ts">
defineProps<{
  ticket?: any;
}>();
</script>

<template>
  <section v-if="ticket?.ticket_seen_by?.length" class="flex flex-col border-t border-black/10 py-3">
    <h2 class="mb-2 font-semibold">{{ ticket.ticket_seen_by.length }} Görüntüleme</h2>

    <div class="flex flex-wrap items-center gap-2">
      <UPopover
        v-for="view in ticket.ticket_seen_by"
        :key="view.user.auth_user_id"
        mode="hover"
        arrow
        :ui="{ content: 'rounded-full shadow' }"
        :content="{ side: 'bottom', sideOffset: 6 }">
        <template #content>
          <div class="flex items-center gap-1.5 px-3 py-1">
            <UiSystemIcon name="doublecheck" class="size-5.5 text-blue-500" />
            <NuxtTime locale="tr-TR" :datetime="view.seen_at" relative class="font-medium text-black/50" />
          </div>
        </template>

        <UiAvatar :path="view.user.avatar_path" :name="`${view.user.first_name ?? ''} ${view.user.last_name ?? ''}`.trim()" class="cursor-pointer border border-zinc-200" />
      </UPopover>
    </div>
  </section>
</template>
