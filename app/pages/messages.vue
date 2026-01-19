<script setup lang="ts">
useSeoMeta({ title: "Mesajlar" });

type Message = { id: string; by: "me" | "other"; text: string; at: string };
type Thread = { id: string; userId: string; name: string; handle: string; lastAt: string; unread: number; messages: Message[] };
type User = { id: string; name: string; handle: string };

const timeHHMM = () => new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());

const route = useRoute();
const router = useRouter();

const users = ref<User[]>([
  { id: "u_rcpy", name: "Recep Ay", handle: "recep-ay" },
  { id: "u_slndrmz", name: "Selen Durmaz", handle: "selen-durmaz" },
  { id: "u_aldrmz", name: "Ali Durmaz", handle: "ali-durmaz" },
  { id: "u_cnsmsk", name: "Cenk Şimşek", handle: "cenk-simsek" },
]);

const dms = ref<Thread[]>([
  {
    id: "dm_rcpy",
    userId: "u_rcpy",
    name: "Recep Ay",
    handle: "recep-ay",
    lastAt: "09:13",
    unread: 2,
    messages: [
      { id: "1", by: "other", text: "ping", at: "09:12" },
      { id: "2", by: "me", text: "pong", at: "09:12" },
      { id: "3", by: "other", text: "yarın deploy var mı?", at: "09:13" },
      { id: "4", by: "me", text: "dummy verilerle ilerliyoruz", at: "09:13" },
    ],
  },
  {
    id: "dm_slndrmz",
    userId: "u_slndrmz",
    name: "Selen Durmaz",
    handle: "selen-durmaz",
    lastAt: "08:41",
    unread: 0,
    messages: [
      { id: "a1", by: "other", text: "ticket #124: acil bakabilir misin?", at: "08:40" },
      { id: "a2", by: "me", text: "bakarım, not aldım.", at: "08:41" },
    ],
  },
]);

const activeId = ref("");
const active = computed(() => dms.value.find((t) => t.id === activeId.value) ?? null);

const query = ref("");
const input = ref("");

const showNewChat = ref(false);
const newChatQuery = ref("");

const includesQ = (s: string, q: string) => s.toLowerCase().includes(q);

const filteredDMs = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return dms.value;
  return dms.value.filter((t) => includesQ(`${t.name} ${t.handle}`, q));
});

const filteredUsers = computed(() => {
  const q = newChatQuery.value.trim().toLowerCase();
  const list = users.value;
  if (!q) return list;
  return list.filter((u) => includesQ(`${u.name} ${u.handle}`, q));
});

const listEl = ref<HTMLElement | null>(null);
const scrollToBottom = async () => {
  await nextTick();
  const el = listEl.value;
  if (!el) return;
  el.scrollTop = el.scrollHeight;
};

const setActive = async (id: string) => {
  activeId.value = id;

  const t = dms.value.find((x) => x.id === id);
  if (t) t.unread = 0;

  await router.replace({ query: { ...route.query, dm: id } });
};

onMounted(async () => {
  const fromQuery = typeof route.query.dm === "string" ? route.query.dm : "";
  const initial = fromQuery && dms.value.some((t) => t.id === fromQuery) ? fromQuery : dms.value[0]?.id;
  if (initial) await setActive(initial);
});

watch(() => activeId.value, scrollToBottom);
watch(() => active.value?.messages.length, scrollToBottom);

const appendMessage = (t: Thread, by: Message["by"], text: string, at = timeHHMM()) => {
  t.messages.push({ id: crypto.randomUUID(), by, text, at });
  t.lastAt = at;
};

const send = () => {
  const text = input.value.trim();
  const t = active.value;
  if (!text || !t) return;

  appendMessage(t, "me", text);
  input.value = "";

  setTimeout(() => appendMessage(t, "other", "ok (dummy)"), 350);
};

const startChatWithUser = async (u: User) => {
  const existing = dms.value.find((t) => t.userId === u.id);
  if (existing) {
    showNewChat.value = false;
    newChatQuery.value = "";
    await setActive(existing.id);
    return;
  }

  const at = timeHHMM();
  const thread: Thread = {
    id: `dm_${crypto.randomUUID().slice(0, 8)}`,
    userId: u.id,
    name: u.name,
    handle: u.handle,
    lastAt: at,
    unread: 0,
    messages: [{ id: crypto.randomUUID(), by: "other", text: "merhaba (dummy)", at }],
  };

  dms.value.unshift(thread);

  showNewChat.value = false;
  newChatQuery.value = "";
  await setActive(thread.id);
};
</script>

<template>
  <section class="flex rounded-[7px] overflow-auto">
    <!-- left -->
    <aside class="relative w-90 max-w-[45%]">
      <div class="flex gap-2 border-b border-black/10 p-2">
        <input v-model="query" placeholder="dm ara..." class="flex-1 w-full border border-black/10 bg-transparent px-2 py-1.5" />
        <button type="button" class="border border-black/10 bg-transparent px-2.5 py-1.5" @click="showNewChat = true">+</button>
      </div>

      <div class="border-b border-black/10 p-2">DIRECT MESSAGES</div>

      <div class="max-h-[72vh] overflow-auto">
        <button
          v-for="d in filteredDMs"
          :key="d.id"
          type="button"
          @click="setActive(d.id)"
          class="block w-full cursor-pointer border-b border-black/10 p-2 text-left"
          :class="d.id === activeId ? 'bg-black/5' : 'bg-transparent'"
        >
          <div class="flex justify-between gap-2">
            <div class="min-w-0 flex-1">
              <div class="truncate">@{{ d.handle }}</div>
              <div class="truncate text-gray-500">
                {{ d.messages[d.messages.length - 1]?.text || "" }}
              </div>
            </div>

            <div class="shrink-0 text-right text-gray-500">
              <div>{{ d.lastAt }}</div>
              <div v-if="d.unread > 0">unread: {{ d.unread }}</div>
            </div>
          </div>
        </button>

        <div v-if="filteredDMs.length === 0" class="p-2 text-gray-500">dm yok</div>
      </div>

      <!-- NEW CHAT overlay -->
      <div v-if="showNewChat" class="absolute inset-0 bg-black/10 p-2">
        <div class="border border-black/10 bg-white">
          <div class="flex items-center justify-between border-b border-black/10 p-2">
            <div class="">NEW CHAT</div>
            <button
              type="button"
              class="cursor-pointer bg-transparent p-1"
              @click="
                showNewChat = false;
                newChatQuery = '';
              "
            >
              x
            </button>
          </div>

          <div class="border-b border-black/10 p-2">
            <input v-model="newChatQuery" placeholder="kullanıcı ara..." class="w-full border border-black/10 bg-transparent px-2 py-1.5" />
          </div>

          <div class="max-h-[60vh] overflow-auto">
            <button v-for="u in filteredUsers" :key="u.id" type="button" class="block w-full cursor-pointer border-b border-black/10 p-2 text-left" @click="startChatWithUser(u)">
              <div>@{{ u.handle }}</div>
              <div class="text-gray-500">{{ u.name }}</div>
            </button>

            <div v-if="filteredUsers.length === 0" class="p-2 text-gray-500">kullanıcı yok</div>
          </div>
        </div>
      </div>
    </aside>

    <!-- right -->
    <main class="flex min-w-0 flex-1 flex-col border-l border-black/10">
      <div class="border-b border-black/10 p-2">
        <div>@{{ active?.handle || "—" }}</div>
        <div class="text-gray-500">{{ active?.name || "" }}</div>
      </div>

      <div ref="listEl" class="flex-1 overflow-auto p-2 space-y-2 flex flex-col">
        <div v-for="m in active?.messages || []" :key="m.id">
          <div class="flex" :class="m.by === 'me' ? 'justify-end' : 'justify-start'">
            <div class="max-w-[80%] border border-black/10 px-2 py-1" :class="m.by === 'me' ? 'bg-black/5 text-right' : 'bg-transparent text-left'">
              <div class="whitespace-pre-wrap wrap-break-word">{{ m.text }}</div>

              <div class="mt-0.5 text-[10px] text-gray-500">
                <span v-if="m.by !== 'me'">@{{ active?.handle || "OTHER" }}</span>
                <span class="mx-1 text-gray-400">·</span>
                <span>{{ m.at }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <form class="flex items-center gap-2 border-t border-black/10 p-2" @submit.prevent="send">
        <span class="text-gray-500">&gt;</span>
        <input v-model="input" placeholder="mesaj yaz..." class="flex-1 w-full border border-black/10 bg-transparent px-2 py-1.5" autocomplete="off" />
        <button type="submit" class="border border-black/10 bg-transparent px-2.5 py-1.5">gönder</button>
      </form>
    </main>
  </section>
</template>
