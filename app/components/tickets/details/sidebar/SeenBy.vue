<script setup lang="ts">
defineProps<{
  ticket?: any;
}>();
</script>

<template>
  <h2 class="font-semibold">{{ ticket.seen_by.length }} Görüntüleme</h2>
  <div class="flex flex-wrap items-center gap-2">
    <UPopover v-for="user in ticket.seen_by" :key="user.auth_user_id" mode="hover" arrow :content="{ side: 'bottom', sideOffset: 6 }">
      <template #content>
        <div class="flex items-center gap-3 px-3 py-2.5">
          <UiAvatar :path="user.avatar_path" :name="`${user.first_name ?? ''} ${user.last_name ?? ''}`.trim()" size="lg" />
          <div class="flex flex-col">
            <span class="text-sm font-semibold text-black/80">{{ `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim() }}</span>
            <div class="flex items-center gap-1 text-xs text-black/40">
              <UiSystemIcon name="doublecheck" class="size-4 text-blue-500" />
              <NuxtTime locale="tr-TR" :datetime="user.seen_at" relative />
            </div>
          </div>
        </div>
      </template>

      <UiAvatar :path="user.avatar_path" :name="`${user.first_name ?? ''} ${user.last_name ?? ''}`.trim()" class="cursor-pointer" />
    </UPopover>
  </div>
</template>
