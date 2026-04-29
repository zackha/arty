<script setup lang="ts">
import type { EditorToolbarItem } from "@nuxt/ui";
import { TaskList } from "@tiptap/extension-task-list";
import { TaskItem } from "@tiptap/extension-task-item";

defineProps<{
  placeholder?: string;
  ui?: Record<string, any>;
}>();

const model = defineModel<string>({ default: "" });
const editorInstance = shallowRef<any | null>(null);
const isTaskListActive = ref(false);

const extensions = [TaskList, TaskItem.configure({ nested: true })] as any[];

const items: EditorToolbarItem[][] = [
  [
    {
      icon: "i-lucide-heading",
      tooltip: { text: "Başlıklar" },
      content: { align: "start" },
      items: [
        { kind: "paragraph", icon: "i-lucide-pilcrow", label: "Paragraf" },
        { kind: "heading", level: 1, icon: "i-lucide-heading-1", label: "Başlık 1" },
        { kind: "heading", level: 2, icon: "i-lucide-heading-2", label: "Başlık 2" },
        { kind: "heading", level: 3, icon: "i-lucide-heading-3", label: "Başlık 3" },
        { kind: "heading", level: 4, icon: "i-lucide-heading-4", label: "Başlık 4" },
        { kind: "heading", level: 5, icon: "i-lucide-heading-5", label: "Başlık 5" },
        { kind: "heading", level: 6, icon: "i-lucide-heading-6", label: "Başlık 6" },
      ],
    },
  ],
  [
    { kind: "mark", mark: "bold", icon: "i-lucide-bold", tooltip: { text: "Kalın" } },
    { kind: "mark", mark: "italic", icon: "i-lucide-italic", tooltip: { text: "İtalik" } },
    { kind: "mark", mark: "underline", icon: "i-lucide-underline", tooltip: { text: "Altı Çizili" } },
    { kind: "mark", mark: "strike", icon: "i-lucide-strikethrough", tooltip: { text: "Üstü Çizili" } },
  ],
  [
    { kind: "link", icon: "i-lucide-link", tooltip: { text: "Bağlantı" } },
    { kind: "blockquote", icon: "i-lucide-quote", tooltip: { text: "Alıntı" } },
  ],
  [
    {
      icon: "i-lucide-list",
      tooltip: { text: "Listeler" },
      content: { align: "start" },
      items: [
        { kind: "bulletList", icon: "i-lucide-list", label: "Madde İşaretli Liste" },
        { kind: "orderedList", icon: "i-lucide-list-ordered", label: "Numaralı Liste" },
        { kind: "taskList", icon: "i-lucide-list-checks", label: "Görev Listesi" },
      ],
    },
  ],
  [
    { kind: "horizontalRule", icon: "i-lucide-minus", tooltip: { text: "Ayırıcı" } },
    { kind: "clearFormatting", icon: "i-lucide-remove-formatting", tooltip: { text: "Biçimlendirmeyi Temizle" } },
  ],
];

const shouldShowToolbar = ({ view, state, from, to }: any) => view.hasFocus() && from !== to && !state.selection.empty && !!state.doc.textBetween(from, to, " ", " ").trim();

const setEditor = (editor: any) => {
  editorInstance.value = editor;
  editor.on("selectionUpdate", () => (isTaskListActive.value = editor.isActive("taskList")));
};

const toggleTaskList = () => {
  const editor = editorInstance.value;
  if (!editor) return;

  editor
    .chain()
    .focus(editor.view.hasFocus() ? undefined : "end")
    .toggleTaskList()
    .run();
  isTaskListActive.value = editor.isActive("taskList");
};

defineExpose({ isTaskListActive, toggleTaskList });
</script>

<template>
  <UEditor v-slot="{ editor }" v-model="model" content-type="markdown" :placeholder="placeholder" :ui="ui" :extensions="extensions">
    <UEditorToolbar :editor="editor" :items="items" layout="bubble" :should-show="shouldShowToolbar" @vue:mounted="setEditor(editor)" />
  </UEditor>
</template>
