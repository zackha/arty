<script setup lang="ts">
defineProps<{
  pending: boolean;
  groupThread: boolean;
  threadTitle: string;
  typingText: string;
  pendingIconSrc: string | null;
  avatarPath: string | null;
  avatarBucket: string;
}>();

const emit = defineEmits<{
  (e: "settings"): void;
  (e: "remove"): void;
}>();
</script>

<template>
  <header class="border-b border-black/10 px-4 py-3">
    <div class="flex items-start justify-between gap-3">
      <div class="flex min-w-0 items-start gap-3">
        <UiAvatar :src="pending && groupThread ? pendingIconSrc : null" :path="avatarPath" :bucket="avatarBucket" :name="threadTitle" size="sm" class="size-9 shrink-0" />
        <div class="min-w-0">
          <div class="truncate font-medium">{{ threadTitle }}</div>
          <div v-if="typingText" class="text-xs text-black/45">{{ typingText }}</div>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button v-if="groupThread && !pending" class="px-2 py-1 text-xs text-black/45 hover:bg-black/5 hover:text-black" @click="emit('settings')">Ayarlar</button>
        <button class="px-2 py-1 text-xs text-black/45 hover:bg-black/5 hover:text-black" @click="emit('remove')">{{ pending ? "Vazgec" : "Sil" }}</button>
      </div>
    </div>
  </header>
</template>
