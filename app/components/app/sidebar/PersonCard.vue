<script setup lang="ts">
const props = defineProps<{ userId: string }>();

const { name, status, user } = useWorkspaceUser(() => props.userId);
const popoverOpen = ref(false);
</script>

<template>
  <UPopover v-model:open="popoverOpen" :content="{ side: 'right', align: 'start' }" :ui="{ content: 'w-71 rounded-3xl' }">
    <UTooltip :content="{ side: 'right' }" :text="name">
      <button type="button" class="flex w-full cursor-pointer items-center gap-2 rounded-xl p-2 hover:bg-zinc-800/10">
        <UiAvatar :name="name" :path="user?.avatar_path" loading="lazy" :status="status" class="transition-opacity duration-300" :class="{ 'opacity-20': !status }" size="xs" />
      </button>
    </UTooltip>

    <template #content>
      <UiPersonCard :user-id="userId" @close="popoverOpen = false" />
    </template>
  </UPopover>
</template>
