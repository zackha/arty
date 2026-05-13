<script setup lang="ts">
const props = defineProps<{ userId: string; isMe?: boolean }>();
const emit = defineEmits<{ "open-ticket": [userId: string] }>();

const { name, online, user } = useWorkspaceUser(() => props.userId);
const popoverOpen = ref(false);
</script>

<template>
  <UPopover v-model:open="popoverOpen" :content="{ side: 'right', align: 'start' }" :ui="{ content: 'shadow-card w-46 ring-0 rounded-3xl overflow-hidden' }">
    <UTooltip :delay-duration="0" :content="{ side: 'right' }" :ui="{ content: 'font-medium bg-black text-white ring-black' }" :text="name">
      <button type="button" class="flex w-full cursor-pointer items-center gap-2 rounded-xl p-2 transition hover:bg-zinc-800/10">
        <UiAvatar :name="name" :path="user?.avatar_path" loading="lazy" :class="{ 'opacity-20': !online }" size="xs" />
      </button>
    </UTooltip>

    <template #content>
      <UiPersonCard :user-id="userId" :is-me="isMe" @close="popoverOpen = false" @open-ticket="emit('open-ticket', $event)" />
    </template>
  </UPopover>
</template>
