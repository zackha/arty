<script setup lang="ts">
defineProps<{
  pending: boolean;
  groupThread: boolean;
  threadTitle: string;
  typingText: string;
  avatarSrc: string | null;
  avatarPath: string | null;
  avatarBucket: string;
}>();

const emit = defineEmits<{
  (e: "settings"): void;
  (e: "remove"): void;
}>();
</script>

<template>
  <header class="flex items-center justify-between bg-white px-4 py-2.5 shadow">
    <div class="flex w-full items-center justify-between gap-3">
      <div class="flex min-w-0 items-center gap-3">
        <UiAvatar :src="groupThread ? avatarSrc : null" :path="avatarPath" :bucket="avatarBucket" :name="threadTitle" size="xl" class="shrink-0" />
        <div class="min-w-0">
          <div class="truncate text-base">{{ threadTitle }}</div>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button v-if="groupThread && !pending" type="button" class="cursor-pointer px-2 py-1 text-xs text-black/45 hover:bg-black/5 hover:text-black" @click="emit('settings')">
          Ayarlar
        </button>

        <button type="button" class="cursor-pointer px-2 py-1 text-xs text-black/45 hover:bg-black/5 hover:text-black" @click="emit('remove')">
          {{ pending ? "Vazgec" : "Sil" }}
        </button>
      </div>
    </div>
  </header>
</template>
