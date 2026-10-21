<script setup lang="ts">
const emit = defineEmits<{
  remove: [id: string];
}>();

const { activeMessages, meId, activeThread, isGroup, usersById, userName, updateMessage, activeId } = useMessages();

// ── Computed ───────────────────────────────────────────────────────────
const inGroup = computed(() => isGroup(activeThread.value));
const isMine = (msg: ChatMessage) => msg.author_id === meId.value;
const sender = (msg: ChatMessage) => usersById.value.get(msg.author_id);

// ── Edit modal ─────────────────────────────────────────────────────────
const editingMessage = ref<ChatMessage | null>(null);

const startEdit = (msg: ChatMessage) => {
  editingMessage.value = msg;
};

const closeEdit = () => {
  editingMessage.value = null;
};

const handleSave = async (messageId: string, body: string) => {
  if (!activeId.value) return;
  try {
    await updateMessage(activeId.value, messageId, body);
    closeEdit();
  } catch {
    push.error("Mesaj düzenlenemedi.");
  }
};

// ── Day separators ─────────────────────────────────────────────────────
const dateFormatter = new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric" });

const dayLabel = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  const today = new Date();
  const diffDays = Math.round((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())) / 86400000);
  if (diffDays <= 0) return "Bugün";
  if (diffDays === 1) return "Dün";
  if (diffDays <= 6) return `${diffDays} gün önce`;
  return dateFormatter.format(date);
};

const timeline = computed(() =>
  activeMessages.value.flatMap((message, index, items) => {
    const day = message.created_at.slice(0, 10);
    const entries: ({ kind: "day"; key: string; label: string } | { kind: "message"; key: string; message: ChatMessage })[] = [];
    if (items[index - 1]?.created_at.slice(0, 10) !== day) entries.push({ kind: "day", key: `day:${day}`, label: dayLabel(message.created_at) });
    entries.push({ kind: "message", key: message.id, message });
    return entries;
  }),
);

// ── Scroll ─────────────────────────────────────────────────────────────
const listEl = ref<HTMLElement | null>(null);

const scrollToBottom = async () => {
  await nextTick();
  if (listEl.value) listEl.value.scrollTop = listEl.value.scrollHeight;
};

defineExpose({ scrollToBottom });
</script>

<template>
  <div ref="listEl" class="min-h-0 flex-1 overflow-auto px-16 py-8">
    <div class="space-y-3">
      <template v-for="item in timeline" :key="item.key">
        <!-- Day separator -->
        <div v-if="item.kind === 'day'" class="flex justify-center py-2">
          <div class="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-black/60 shadow">{{ item.label }}</div>
        </div>

        <!-- Message -->
        <div v-else class="flex items-end gap-2" :class="isMine(item.message) ? 'justify-end' : 'justify-start'">
          <!-- Sender avatar (groups only, others' messages) -->
          <div v-if="inGroup && !isMine(item.message)" class="shrink-0 self-start">
            <UiAvatar :path="sender(item.message)?.avatar_path" bucket="user-avatars" :name="userName(sender(item.message))" size="xs" />
          </div>

          <!-- Bubble -->
          <div class="max-w-[60%] wrap-anywhere">
            <div class="group relative rounded-2xl px-3 py-2 shadow" :class="isMine(item.message) ? 'bg-snowy-mint-100 rounded-tr-md' : 'rounded-tl-md bg-white'">
              <!-- Sender name (groups, others) -->
              <div v-if="inGroup && !isMine(item.message)" class="font-semibold text-black/30">
                {{ userName(sender(item.message)) }}
              </div>

              <!-- Normal view -->
              <UiMarkdown v-if="item.message.body" :value="item.message.body" class="font-medium" />
              <UiAttachmentList v-if="item.message.attachments?.length" :items="item.message.attachments" :removable="false" variant="message" />

              <!-- Time + read receipts -->
              <div class="flex items-center justify-end gap-1">
                <span v-if="item.message.edited_at" class="text-xs text-black/30 italic">düzenlendi</span>
                <NuxtTime :datetime="item.message.created_at" locale="tr-TR" hour="2-digit" minute="2-digit" class="text-xs text-black/30" />
                <UPopover
                  v-if="isMine(item.message) && item.message.read_by?.length"
                  mode="hover"
                  :ui="{ content: 'rounded-2xl' }"
                  :content="{ side: 'bottom', align: 'end', sideOffset: 6 }">
                  <UIcon name="i-akar-icons-double-check" class="size-4.5 cursor-default text-blue-400" />
                  <template #content>
                    <div class="flex max-h-48 flex-col gap-2 overflow-y-auto px-3 py-2">
                      <div v-for="r in item.message.read_by" :key="r.user_id" class="flex items-center gap-2">
                        <UiAvatar :path="usersById.get(r.user_id)?.avatar_path" bucket="user-avatars" :name="userName(usersById.get(r.user_id))" size="xs" />
                        <div class="flex flex-col">
                          <span class="text-xs font-medium">{{ userName(usersById.get(r.user_id)) }}</span>
                          <NuxtTime :datetime="r.read_at" locale="tr-TR" relative class="text-xs text-black/40" />
                        </div>
                      </div>
                    </div>
                  </template>
                </UPopover>
              </div>

              <!-- Edit + Delete buttons -->
              <button
                v-if="isMine(item.message)"
                type="button"
                class="absolute top-0 -right-12 flex size-5 cursor-pointer items-center justify-center rounded bg-zinc-600 opacity-0 transition group-hover:opacity-100"
                @click="startEdit(item.message)">
                <UIcon name="i-akar-icons-pencil" class="size-2.5 text-white" />
              </button>
              <button
                v-if="isMine(item.message)"
                type="button"
                class="absolute top-0 -right-6 flex size-5 cursor-pointer items-center justify-center rounded bg-zinc-600 opacity-0 transition group-hover:opacity-100"
                @click="emit('remove', item.message.id)">
                <UIcon name="i-akar-icons-trash-can" class="size-2.5 text-white" />
              </button>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>

  <MessagesChatEditModal :message="editingMessage" @save="handleSave" @close="closeEdit" />
</template>
