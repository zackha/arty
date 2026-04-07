<script setup lang="ts">
import type { EditorToolbarItem } from "@nuxt/ui";

defineProps<{
  placeholder?: string;
  ui?: Record<string, any>;
}>();

const model = defineModel<string>({ default: "" });

const items: EditorToolbarItem[][] = [
  [
    { kind: "mark", mark: "bold", icon: "i-solar-text-bold-bold" },
    { kind: "mark", mark: "italic", icon: "i-solar-text-italic-bold" },
    { kind: "link", icon: "i-solar-link-round-bold" },
    { kind: "bulletList", icon: "i-solar-checklist-bold" },
  ],
];
</script>

<template>
  <UEditor v-slot="{ editor }" v-model="model" content-type="markdown" :placeholder="placeholder" :ui="ui">
    <UEditorToolbar :editor="editor" :items="items" layout="bubble" />
  </UEditor>
</template>
