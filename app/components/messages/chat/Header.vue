<script setup lang="ts">
const emit = defineEmits<{
  settings: [];
  remove: [];
}>();

const { activeThread, threadTitle, isGroup, threadAvatar, threadIconSrc, threadAvatarBucket, isPending } = useMessages();

const inGroup = computed(() => isGroup(activeThread.value));
</script>

<template>
  <header class="flex items-center justify-between gap-3 bg-white px-4 py-2.5 shadow">
    <div class="flex min-w-0 items-center gap-3">
      <UiAvatar
        :src="inGroup ? threadIconSrc(activeThread) : null"
        :path="threadAvatar(activeThread)"
        :bucket="threadAvatarBucket(activeThread)"
        :name="threadTitle(activeThread)"
        size="xl"
        class="shrink-0" />
      <div class="truncate text-base">{{ threadTitle(activeThread) }}</div>
    </div>

    <div class="flex shrink-0 items-center gap-1">
      <button
        v-if="inGroup && !isPending()"
        type="button"
        class="cursor-pointer rounded-lg px-2 py-1 text-xs text-black/45 transition hover:bg-black/5 hover:text-black"
        @click="emit('settings')">
        Ayarlar
      </button>
      <button
        type="button"
        class="cursor-pointer rounded-lg px-2 py-1 text-xs text-black/45 transition hover:bg-black/5 hover:text-black"
        @click="emit('remove')">
        Sil
      </button>
    </div>
  </header>
</template>
