<script setup lang="ts">
import MarkdownIt from "markdown-it";

const {
  value = "",
  ui = "default",
  class: cls,
} = defineProps<{
  value?: string;
  class?: string;
  ui?: "default" | "compact" | "flush";
}>();

const md = new MarkdownIt({
  breaks: true,
  linkify: true,
});

const rendered = computed(() => {
  const source = value.trim();
  return source ? md.render(source) : "";
});
</script>

<template>
  <div :class="['markdown-body', ui === 'compact' ? 'markdown-body-compact text-[11px]' : ui === 'flush' ? '' : 'p-4', cls]" v-html="rendered" />
</template>
