<script setup lang="ts">
// One step of the new chat flow: a panel over the thread list with WhatsApp's header, a back arrow and the step's title.
defineProps<{ title: string }>();

const emit = defineEmits<{ back: [] }>();
</script>

<template>
  <section class="absolute inset-0 z-10 flex flex-col bg-white">
    <header class="flex h-16 shrink-0 items-center p-2.5">
      <button type="button" class="flex size-10 cursor-pointer items-center justify-center rounded-full hover:bg-desert-storm-50" aria-label="Geri" @click="emit('back')">
        <UiSystemIcon name="arrow.left" weight="semibold" class="size-4.75 -translate-y-[0.5px]" />
      </button>
      <h2 class="ms-2 text-base/6 font-[420]">{{ title }}</h2>
    </header>

    <slot />
  </section>
</template>
