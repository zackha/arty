<script setup lang="ts">
useSeoMeta({ title: "Mesajlar" });

const { me, users: workspaceUsers } = useWorkspace();

const threads = ref<ChatThread[]>([]);
const messages = ref<ChatMessage[]>([]);
const activeId = ref("");
const selectedId = ref("");
const input = ref("");
const listEl = ref<HTMLElement | null>(null);

const meId = computed(() => me.value?.auth_user_id || "");
const users = computed(() => (workspaceUsers.value || []).filter((user) => user.auth_user_id !== meId.value));
const activeThread = computed(() => threads.value.find((thread) => thread.id === activeId.value) ?? null);
const name = (user?: { first_name?: string | null; last_name?: string | null } | null) => `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() || "İsimsiz";
const title = (thread?: ChatThread | null) => thread?.display_title || "Sohbet";

const scroll = async () => {
  await nextTick();
  if (listEl.value) listEl.value.scrollTop = listEl.value.scrollHeight;
};

const touch = (id: string, patch: Partial<ChatThread>) => {
  const thread = threads.value.find((item) => item.id === id);
  if (!thread) return;
  threads.value = [{ ...thread, ...patch }, ...threads.value.filter((item) => item.id !== id)];
};

const open = async (id: string) => {
  if (!id) return;
  activeId.value = id;
  messages.value = await $fetch<ChatMessage[]>(`/api/chat/threads/${id}/messages`).catch(() => []);
  await scroll();
};

const load = async () => {
  if (!meId.value) return;
  threads.value = await $fetch<ChatThread[]>("/api/chat/threads").catch(() => []);
  if (!activeId.value && threads.value[0]) await open(threads.value[0].id);
};

const start = async () => {
  if (!selectedId.value) return;
  const user = users.value.find((item) => item.auth_user_id === selectedId.value);
  const thread = await $fetch<{ id: string; reused?: boolean }>("/api/chat/threads", {
    method: "POST",
    body: { participantIds: [selectedId.value] },
  });
  selectedId.value = "";
  if (thread.reused) return void (await open(thread.id));
  threads.value = [{ id: thread.id, display_title: name(user), last_message_at: null, last_message_body: "", created_at: new Date().toISOString() }, ...threads.value];
  activeId.value = thread.id;
  messages.value = [];
};

const send = async () => {
  const body = input.value.trim();
  if (!activeId.value || !body) return;
  const message = await $fetch<ChatMessage>(`/api/chat/threads/${activeId.value}/messages`, { method: "POST", body: { body } });
  input.value = "";
  messages.value.push(message);
  touch(activeId.value, { last_message_body: body, last_message_at: message.created_at });
  await scroll();
};

watch(() => meId.value, load, { immediate: true });
</script>

<template>
  <section class="flex h-full min-h-0">
    <aside class="flex w-72 shrink-0 flex-col gap-2 border-r border-black/10 p-3">
      <div class="flex gap-2">
        <select v-model="selectedId" class="h-10 flex-1 rounded-xl border border-black/10 bg-white px-3 text-sm">
          <option value="">Yeni DM seç...</option>
          <option v-for="user in users" :key="user.auth_user_id" :value="user.auth_user_id">{{ name(user) }}</option>
        </select>
        <button class="rounded-xl bg-black px-3 text-sm text-white" :disabled="!selectedId" @click="start">Ac</button>
      </div>

      <button
        v-for="thread in threads"
        :key="thread.id"
        class="rounded-2xl px-3 py-2 text-left"
        :class="thread.id === activeId ? 'bg-black/5' : 'hover:bg-black/5'"
        @click="open(thread.id)">
        <div class="flex items-center justify-between gap-2">
          <div class="truncate font-medium">{{ title(thread) }}</div>
        </div>
        <div class="truncate text-sm text-black/50">{{ thread.last_message_body || "Mesaj yok" }}</div>
      </button>
    </aside>

    <main class="flex min-w-0 flex-1 flex-col bg-neutral-50">
      <div v-if="!activeThread" class="m-auto text-sm text-black/40">Bir sohbet seç.</div>

      <template v-else>
        <header class="border-b border-black/10 bg-white px-4 py-3 font-medium">{{ title(activeThread) }}</header>

        <div ref="listEl" class="min-h-0 flex-1 space-y-3 overflow-auto p-4">
          <div v-for="message in messages" :key="message.id" class="flex" :class="message.author_id === meId ? 'justify-end' : 'justify-start'">
            <div class="max-w-[75%] rounded-2xl px-3 py-2 text-sm" :class="message.author_id === meId ? 'bg-black text-white' : 'bg-white shadow-sm'">
              <div class="whitespace-pre-wrap">{{ message.body }}</div>
              <NuxtTime :datetime="message.created_at" locale="tr-TR" hour="2-digit" minute="2-digit" class="mt-1 block text-[11px] opacity-60" />
            </div>
          </div>
        </div>

        <form class="flex gap-2 border-t border-black/10 bg-white p-3" @submit.prevent="send">
          <textarea
            v-model="input"
            rows="1"
            class="min-h-10 flex-1 resize-none rounded-2xl bg-neutral-100 px-3 py-2 text-sm outline-none"
            placeholder="Mesaj yaz..."
            @keydown.enter.exact.prevent="send" />
          <button class="rounded-2xl bg-black px-4 text-sm text-white" :disabled="!input.trim()">Gonder</button>
        </form>
      </template>
    </main>
  </section>
</template>
