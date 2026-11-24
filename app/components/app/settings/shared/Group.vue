<script setup lang="ts">
// A grouped form box, as macOS 27's settings lay them out: rows on a tinted panel 10pt under the box before it, or 26pt
// under it with a bold heading (and a note) of its own; a footnote below.
defineProps<{ title?: string; description?: string; footer?: string }>();
</script>

<template>
  <section :class="title ? 'not-first:mt-6.5' : 'not-first:mt-2.5'">
    <header v-if="title" class="mb-2.5 px-2.5">
      <h3 class="font-semibold">{{ title }}</h3>
      <p v-if="description" class="mt-0.5 text-black/50">{{ description }}</p>
    </header>

    <div class="overflow-hidden squircle-xl bg-desert-storm-50">
      <slot />
    </div>

    <p v-if="footer || $slots.footer" class="mt-1.75 px-2.5 text-xs text-black/50">
      <slot name="footer">{{ footer }}</slot>
    </p>
  </section>
</template>
