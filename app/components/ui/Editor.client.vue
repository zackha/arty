<script setup lang="ts">
import type { EditorToolbarItem } from "@nuxt/ui";
import { TaskList } from "@tiptap/extension-task-list";
import { TaskItem } from "@tiptap/extension-task-item";

const props = defineProps<{
  placeholder?: string;
  ui?: Record<string, any>;
  users?: Array<Person & { auth_user_id: string }>;
}>();

const { me } = useWorkspace();

const mentionConfig = {
  renderHTML({ options, node }: any) {
    const isSelf = me.value?.auth_user_id === node.attrs.id;
    const cls = isSelf ? "mention mention-self" : "mention";
    return ["span", { ...options.HTMLAttributes, "data-type": "mention", class: cls }, `${node.attrs.mentionSuggestionChar ?? "@"}${node.attrs.label ?? node.attrs.id}`];
  },
} as any;

const model = defineModel<string>({ default: "" });
const editorInstance = shallowRef<any | null>(null);
const isTaskListActive = ref(false);
const { getPublicUrl } = useFileStorage();

const extensions = [TaskList, TaskItem.configure({ nested: true })] as any[];

// The mention menu draws UAvatar itself, so it gets UiAvatar's initials and colours here
const mentionItems = computed(() =>
  (props.users ?? []).map((u) => {
    const label = personName(u);
    return { id: u.auth_user_id, label, avatar: { src: getPublicUrl("user-avatars", u.avatar_path), alt: label, ui: AVATAR_UI, ...avatarFallback(label) } };
  }),
);

const appendToContainer = () => editorInstance.value?.view.dom.closest('[role="dialog"]') ?? document.body;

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

// A focus asked for before the editor exists (it is made once the editor mounts) is kept and given once it does
let focusPending = false;

const setEditor = (editor: any) => {
  editorInstance.value = editor;
  editor.on("selectionUpdate", () => (isTaskListActive.value = editor.isActive("taskList")));
  if (focusPending) {
    focusPending = false;
    editor.commands.focus("end");
  }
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

const insertMention = () => {
  const editor = editorInstance.value;
  if (!editor) return;
  editor
    .chain()
    .focus(editor.view.hasFocus() ? undefined : "end")
    .insertContent("@")
    .run();
};

const focus = () => {
  if (editorInstance.value) editorInstance.value.commands.focus("end");
  else focusPending = true;
};

// A pane or modal that fades out is unmounted when the fade starts, and tiptap's destroy() empties the editor right
// then, so the text vanished and note cards collapsed mid-fade. This runs just before destroy() (a parent's hook
// comes first): a still copy of the editor takes its place until the fading element is removed.
onBeforeUnmount(() => {
  const dom = editorInstance.value?.view.dom as HTMLElement | undefined;
  if (!dom?.parentNode) return;
  dom.parentNode.insertBefore(dom.cloneNode(true), dom);
  dom.style.display = "none";
});

defineExpose({ isTaskListActive, toggleTaskList, insertMention, focus });
</script>

<template>
  <UEditor v-slot="{ editor }" v-model="model" content-type="markdown" :placeholder="placeholder" :ui="ui" :extensions="extensions" :mention="mentionConfig">
    <UEditorToolbar :editor="editor" :items="items" layout="bubble" :should-show="shouldShowToolbar" @vue:mounted="setEditor(editor)" />
    <UEditorMentionMenu v-if="mentionItems.length" :editor="editor" :items="mentionItems" plugin-key="mentionMenu" :append-to="appendToContainer" />
  </UEditor>
</template>
