<script setup lang="ts">
import MarkdownIt from "markdown-it";

const {
  value = "",
  ui = "default",
  class: cls,
} = defineProps<{
  value?: string;
  class?: string;
  ui?: "default" | "compact";
}>();

const md = new MarkdownIt({ breaks: true, linkify: true });
</script>

<template>
  <div class="markdown-preview" :class="[ui === 'compact' ? 'text-[10px] *:my-2' : 'p-4 *:my-4 [&_p]:leading-5.5', cls]" v-html="md.render(value)" />
</template>

<style scoped>
.markdown-preview :deep(*:first-child) {
  margin-top: 0;
}
.markdown-preview :deep(*:last-child) {
  margin-bottom: 0;
}
.markdown-preview :deep(img) {
  border-radius: 0.5rem;
}
</style>
