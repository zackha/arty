<script setup lang="ts">
import type { EditorToolbarItem } from "@nuxt/ui";
import { TaskList } from "@tiptap/extension-task-list";
import { TaskItem } from "@tiptap/extension-task-item";

const props = defineProps<{
  placeholder?: string;
  ui?: Record<string, any>;
  users?: Array<{ auth_user_id: string; first_name?: string | null; last_name?: string | null; avatar_path?: string | null }>;
}>();

const { me } = useWorkspace();

const mentionConfig = {
  renderHTML({ options, node }: any) {
    const isSelf = me.value?.auth_user_id === node.attrs.id;
    const cls = isSelf ? `${options.HTMLAttributes?.class ?? ""} mention-self`.trim() : (options.HTMLAttributes?.class ?? "");
    return ["span", { ...options.HTMLAttributes, "data-type": "mention", class: cls }, `${node.attrs.mentionSuggestionChar ?? "@"}${node.attrs.label ?? node.attrs.id}`];
  },
} as any;

const model = defineModel<string>({ default: "" });
const editorInstance = shallowRef<any | null>(null);
const isTaskListActive = ref(false);
const supabase = useSupabaseClient();

const extensions = [TaskList, TaskItem.configure({ nested: true })] as any[];

const PALETTES = [
  ["bg-rose-300", "text-rose-700"],
  ["bg-orange-300", "text-orange-700"],
  ["bg-yellow-300", "text-yellow-700"],
  ["bg-lime-300", "text-lime-700"],
  ["bg-emerald-300", "text-emerald-700"],
  ["bg-cyan-300", "text-cyan-700"],
  ["bg-sky-300", "text-sky-700"],
  ["bg-blue-300", "text-blue-700"],
  ["bg-indigo-300", "text-indigo-700"],
  ["bg-violet-300", "text-violet-700"],
  ["bg-fuchsia-300", "text-fuchsia-700"],
  ["bg-zinc-300", "text-zinc-700"],
  ["bg-stone-300", "text-stone-700"],
] as const;

const mentionItems = computed(() =>
  (props.users ?? []).map((u) => {
    const label = `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim();
    const src = u.avatar_path ? supabase.storage.from("user-avatars").getPublicUrl(u.avatar_path).data.publicUrl : undefined;
    const [bg, text] = PALETTES[Array.from(label || "?").reduce((s, c) => s + c.charCodeAt(0), 0) % PALETTES.length]!;
    return { id: u.auth_user_id, label, avatar: { src, alt: label, ui: { root: bg, fallback: text } } };
  }),
);

const appendToBody = import.meta.client ? () => document.body : undefined;

const getMentionedUserIds = (): string[] => {
  if (!editorInstance.value) return [];
  const ids: string[] = [];
  const traverse = (node: any) => {
    if (node.type === "mention" && node.attrs?.id) ids.push(node.attrs.id);
    if (node.content) node.content.forEach(traverse);
  };
  traverse(editorInstance.value.getJSON());
  return [...new Set(ids)];
};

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

const insertMention = () => {
  const editor = editorInstance.value;
  if (!editor) return;
  editor
    .chain()
    .focus(editor.view.hasFocus() ? undefined : "end")
    .insertContent("@")
    .run();
};

defineExpose({ isTaskListActive, toggleTaskList, getMentionedUserIds, insertMention });
</script>

<template>
  <UEditor v-slot="{ editor }" v-model="model" content-type="markdown" :placeholder="placeholder" :ui="ui" :extensions="extensions" :mention="mentionConfig">
    <UEditorToolbar :editor="editor" :items="items" layout="bubble" :should-show="shouldShowToolbar" @vue:mounted="setEditor(editor)" />
    <UEditorMentionMenu v-if="mentionItems.length" :editor="editor" :items="mentionItems" plugin-key="mentionMenu" :append-to="appendToBody" />
  </UEditor>
</template>
