<script setup lang="ts">
const props = defineProps<{ userId: string }>();

const { name, status, user } = useWorkspaceUser(() => props.userId);
const popoverOpen = ref(false);
</script>

<template>
  <UPopover v-model:open="popoverOpen" :content="{ side: 'right', align: 'start' }" :ui="{ content: 'shadow-card w-46 ring-0 rounded-3xl overflow-hidden' }">
    <UTooltip :delay-duration="0" :content="{ side: 'right' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" :text="name">
      <button type="button" class="flex w-full cursor-pointer items-center gap-2 rounded-xl p-2 transition hover:bg-zinc-800/10">
        <UiAvatar :name="name" :path="user?.avatar_path" loading="lazy" :status="status" class="transition-opacity duration-300" :class="{ 'opacity-20': !status }" size="xs" />
      </button>
    </UTooltip>

    <template #content>
      <UiPersonCard :user-id="userId" @close="popoverOpen = false" />
    </template>
  </UPopover>
</template>
