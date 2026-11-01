<script setup lang="ts">
defineProps<{ messages: { text: string; mine: boolean; time: string }[] }>();
</script>

<!-- The app's chat wallpaper with its bubbles -->
<template>
  <div class="bg-desert-storm-75 flex flex-col bg-[url('/chat-bg.svg')] bg-cover bg-center">
    <slot name="header" />
    <div class="flex min-h-0 flex-1 flex-col justify-end gap-1.5 px-6 py-4">
      <div
        v-for="(message, i) in messages"
        :key="i"
        class="max-w-[70%] rounded-[0.875rem] pt-1.75 pr-2.5 pb-1.25 pl-3 leading-5 wrap-anywhere shadow-[0_1px_1px_rgb(0_0_0/0.08)]"
        :class="message.mine ? 'bg-snowy-mint-100 self-end' : 'self-start bg-white'">
        {{ message.text }}<small class="float-right mt-1.25 ml-2.5 text-[0.6875rem] leading-3.5 text-black/42 tabular-nums">{{ message.time }}</small>
      </div>
    </div>
    <slot />
  </div>
</template>
