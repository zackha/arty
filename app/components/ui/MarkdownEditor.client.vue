<script setup lang="ts">
import type { EditorToolbarItem } from "@nuxt/ui";

defineProps<{
  placeholder?: string;
  ui?: Record<string, any>;
  autofocus?: boolean;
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

const shouldShowToolbar = ({ view, state, from, to }: any) => view.hasFocus() && from !== to && !state.selection.empty && !!state.doc.textBetween(from, to, " ", " ").trim();
</script>

<template>
  <UEditor v-slot="{ editor }" v-model="model" content-type="markdown" :placeholder="placeholder" :ui="ui" :autofocus="autofocus">
    <UEditorToolbar :editor="editor" :items="items" layout="bubble" :should-show="shouldShowToolbar" />
  </UEditor>
</template>
