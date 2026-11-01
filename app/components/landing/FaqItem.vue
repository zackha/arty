<script setup lang="ts">
defineProps<{ question: string; answer: string; open?: boolean }>();
</script>

<template>
  <!-- One answer open at a time -->
  <details name="faq" :open="open" class="group shadow-rule-top">
    <summary
      class="flex min-h-[round(4rem,2px)] cursor-pointer list-none items-center justify-between gap-4 text-[1.125rem] leading-[round(1.5rem,2px)] tracking-[-0.012em] focus-visible:-outline-offset-2 max-lg:min-h-0 max-lg:py-[round(1rem,2px)] [&::-webkit-details-marker]:hidden">
      {{ question }}
      <UiSystemIcon name="plus" weight="medium" class="size-[round(1rem,2px)] text-black/55 transition-[rotate] duration-200 group-open:rotate-45 motion-reduce:transition-none" />
    </summary>
    <p class="max-w-[42rem] pb-[round(1.5rem,2px)] text-[0.9375rem] leading-[round(1.5rem,2px)] tracking-[-0.008em] text-pretty text-black/65">{{ answer }}</p>
  </details>
</template>
