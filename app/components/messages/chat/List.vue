<script setup lang="ts">
const props = defineProps<{
  messages: ChatMessage[];
  meId: string;
  activeThread: ChatThread;
  isGroupThread: (thread?: ChatThread | null) => boolean;
  author: (id?: string) => WorkspaceUser | undefined;
  name: (user?: { first_name?: string | null; last_name?: string | null } | null) => string;
}>();

const emit = defineEmits<{
  (e: "remove", id: string): void;
}>();

const dateFormatter = new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric" });
const dayStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
const dayLabel = (value: string) => {
  const date = new Date(value);
  const diffDays = Math.round((dayStart(new Date()) - dayStart(date)) / 86400000);
  return Number.isNaN(date.getTime()) ? value.slice(0, 10) : diffDays <= 0 ? "Bugün" : diffDays === 1 ? "Dün" : diffDays <= 6 ? `${diffDays} gün önce` : dateFormatter.format(date);
};
const timeline = computed(() =>
  props.messages.flatMap((message, index, items) => {
    const key = message.created_at.slice(0, 10);
    return items[index - 1]?.created_at.slice(0, 10) === key
      ? [{ kind: "message" as const, key: message.id, message }]
      : [
          { kind: "day" as const, key: `day:${key}`, label: dayLabel(message.created_at) },
          { kind: "message" as const, key: message.id, message },
        ];
  }),
);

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
        <div v-if="item.kind === 'day'" class="flex justify-center py-2">
          <div class="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-black/60 shadow">
            {{ item.label }}
          </div>
        </div>

        <div v-else class="flex items-end gap-2" :class="item.message.author_id === props.meId ? 'justify-end' : 'justify-start'">
          <div v-if="props.isGroupThread(props.activeThread) && item.message.author_id !== props.meId" class="shrink-0 self-start">
            <UiAvatar :path="props.author(item.message.author_id)?.avatar_path" bucket="user-avatars" :name="props.name(props.author(item.message.author_id))" size="xs" />
          </div>

          <div class="max-w-[60%]">
            <div class="group relative rounded-2xl px-3 py-2 shadow" :class="item.message.author_id === props.meId ? 'bg-snowy-mint-100 rounded-tr-md' : 'rounded-tl-md bg-white'">
              <div v-if="props.isGroupThread(props.activeThread) && item.message.author_id !== props.meId" class="font-semibold text-black/30">
                {{ props.name(props.author(item.message.author_id)) }}
              </div>

              <UiMarkdownPreview v-if="item.message.body" :value="item.message.body" ui="flush" class="font-medium" />
              <UiAttachmentList v-if="item.message.attachments?.length" :items="item.message.attachments" :removable="false" variant="message" />
              <div class="flex items-center justify-end gap-1">
                <NuxtTime :datetime="item.message.created_at" locale="tr-TR" hour="2-digit" minute="2-digit" class="text-xs text-black/30" />
                <UPopover
                  v-if="item.message.author_id === props.meId && item.message.read_by?.length"
                  mode="hover"
                  :ui="{ content: 'rounded-2xl shadow' }"
                  :content="{ side: 'top', align: 'end', sideOffset: 6 }">
                  <UIcon name="i-akar-icons-double-check" class="size-4.5 cursor-default text-blue-400" />
                  <template #content>
                    <div class="flex flex-col gap-2 px-3 py-2">
                      <div v-for="r in item.message.read_by" :key="r.user_id" class="flex items-center gap-2">
                        <UiAvatar :path="props.author(r.user_id)?.avatar_path" bucket="user-avatars" :name="props.name(props.author(r.user_id))" size="xs" />
                        <div class="flex flex-col">
                          <span class="text-xs font-medium">{{ props.name(props.author(r.user_id)) }}</span>
                          <NuxtTime locale="tr-TR" :datetime="r.read_at" relative class="text-xs text-black/40" />
                        </div>
                      </div>
                    </div>
                  </template>
                </UPopover>
              </div>

              <button
                v-if="item.message.author_id === props.meId"
                type="button"
                class="absolute top-0 -right-6 size-5 items-center justify-center rounded bg-zinc-600 opacity-0 transition group-hover:opacity-100"
                @click="emit('remove', item.message.id)">
                <UIcon name="i-akar-icons-trash-can" class="size-2.5 text-white" />
              </button>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>
