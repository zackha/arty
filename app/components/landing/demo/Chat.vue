<script setup lang="ts">
defineProps<{ chat: { with: LandingPerson; last: string; time: string }; active?: boolean }>();
</script>

<template>
  <div class="flex w-full items-center gap-3 rounded-xl px-3 py-2.5" :class="{ 'bg-desert-storm-50': active }">
    <LandingDemoAvatar :person="chat.with" :size="44" />
    <span class="min-w-0 flex-1">
      <span class="flex justify-between gap-2">
        <b class="truncate text-[0.9375rem] font-medium">{{ LANDING_PEOPLE[chat.with].name }}</b>
        <time class="text-xs text-black/50 tabular-nums">{{ chat.time }}</time>
      </span>
      <span class="mt-0.5 block truncate text-[0.8125rem] text-black/50">{{ chat.last }}</span>
    </span>
  </div>
</template>
