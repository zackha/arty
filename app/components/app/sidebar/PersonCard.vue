<script setup lang="ts">
const props = defineProps<{ userId: string }>();

const { name, status, user } = useWorkspaceUser(() => props.userId);
const popoverOpen = ref(false);
</script>

<template>
  <UPopover v-model:open="popoverOpen" :content="{ side: 'right', align: 'start' }" :ui="{ content: 'w-71 rounded-3xl' }">
    <UTooltip :content="{ side: 'right' }" :text="name">
      <button type="button" class="rail-button">
        <UiAvatar :user="user" loading="lazy" :status="status" class="transition-opacity duration-300" :class="{ 'opacity-20': !status }" size="xs" />
      </button>
    </UTooltip>

    <template #content>
      <UiPersonCard :user-id="userId" @close="popoverOpen = false" />
    </template>
  </UPopover>
</template>
