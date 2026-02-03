<script setup lang="ts">
const user = useSupabaseUser();
const supabase = useSupabaseClient();

useSeoMeta({ title: "Raysdesk..." });

const { data } = useLazyFetch("/api/tickets", { query: { scope: "incoming" } });
const tickets = computed(() => data.value?.tickets ?? []);

const avatarUrl = (p?: string | null) => {
  if (!p) return "";
  return supabase.storage.from("user-avatars").getPublicUrl(p).data.publicUrl;
};

const P: Record<string, string> = { low: "Düşük", medium: "Normal", high: "Yüksek", urgent: "Acil" };
const S: Record<string, string> = { open: "Açık", in_progress: "İşleniyor", resolved: "Tamamlandı", closed: "Kapandı" };

const labelPriority = (v: string) => P[v] ?? v;
const labelStatus = (v: string) => S[v] ?? v;

type Tab = "open" | "closed";
const tab = ref<Tab>("open");

const isOpen = (s: string) => s !== "closed";

type Priority = "low" | "medium" | "high" | "urgent";
const pr = ref<Priority | "">("");
const prOpen = ref(false);

const q = ref("");

const match = (t: any, s: string) => {
  const u = t.created_by_user;
  return (
    (t.title ?? "").toLowerCase().includes(s) ||
    (t.description ?? "").toLowerCase().includes(s) ||
    `${u?.first_name ?? ""} ${u?.last_name ?? ""} ${u?.email ?? ""}`.toLowerCase().includes(s)
  );
};

const PRIORITY_ORDER: Priority[] = ["low", "medium", "high", "urgent"];

const base = computed(() => {
  const s = q.value.trim().toLowerCase();
  const list = pr.value ? tickets.value.filter((t) => t.priority === pr.value) : tickets.value;
  return s ? list.filter((t) => match(t, s)) : list;
});
const counts = computed(() => {
  let open = 0,
    closed = 0;
  for (const t of base.value) {
    if (isOpen(t.status)) {
      open++;
    } else {
      closed++;
    }
  }
  return { open, closed };
});

const tabs = computed(() =>
  [
    counts.value.open ? { k: "open" as const, label: "Açık", n: counts.value.open } : null,
    counts.value.closed ? { k: "closed" as const, label: "Kapalı", n: counts.value.closed } : null,
  ].filter(Boolean),
);

// seçili tab yok olduysa otomatik diğerine geç
watchEffect(() => {
  const hasOpen = counts.value.open > 0;
  const hasClosed = counts.value.closed > 0;
  if (tab.value === "open" && !hasOpen && hasClosed) tab.value = "closed";
  if (tab.value === "closed" && !hasClosed && hasOpen) tab.value = "open";
});

const priorities = computed(() => {
  const s = new Set<Priority>();
  for (const t of tickets.value) if (PRIORITY_ORDER.includes(t.priority as Priority)) s.add(t.priority as Priority);
  return PRIORITY_ORDER.filter((p) => s.has(p));
});

const filteredTickets = computed(() => base.value.filter((t) => (tab.value === "open" ? isOpen(t.status) : t.status === "closed")));

const closePriority = () => (prOpen.value = false);

const prEl = ref<HTMLElement | null>(null);

onMounted(() => {
  const onClick = (e: MouseEvent) => {
    if (prOpen.value && prEl.value && !prEl.value.contains(e.target as Node)) prOpen.value = false;
  };
  document.addEventListener("click", onClick);
  onUnmounted(() => document.removeEventListener("click", onClick));
});
</script>

<template>
  <section v-if="!user" class="flex flex-col items-center">
    <p class="mb-3 text-black/50">basit ve sade bir talep yönetim sistemi.</p>
    <div class="flex items-center gap-2">
      <NuxtLink to="/login" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500"> Giriş Yap </NuxtLink>
      <NuxtLink to="/register" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500"> Kayıt Ol </NuxtLink>
    </div>
  </section>

  <section v-else class="p-6 overflow-auto mx-auto h-screen">
    <Transition name="page" mode="out-in">
      <div v-if="!data">Yükleniyor...</div>
      <div v-else-if="!tickets.length" class="flex flex-col items-center justify-center space-y-3 text-black/50 h-screen">
        <UIcon name="i-akar-icons-open-envelope" class="size-6" /><span>Henüz talep yok</span>
      </div>
      <div v-else class="w-80 space-y-2">
        <UInput
          v-model="q"
          placeholder="Talep ara…"
          class="w-full bg-white shadow rounded-lg"
          :ui="{ trailing: 'pe-1', leadingIcon: 'size-3', base: 'mt-0.5' }"
          icon="i-akar-icons-search"
          size="sm"
          variant="none"
          ><template v-if="q?.length" #trailing> <UButton color="neutral" variant="link" size="xs" icon="i-lucide-circle-x" aria-label="Clear input" @click="q = ''" /> </template
        ></UInput>
        <div class="flex items-center justify-between text-[11px]">
          <div class="flex space-x-2">
            <button
              v-for="x in tabs as any"
              :key="x.k"
              type="button"
              class="px-2.5 py-1 rounded-full shadow inline-flex items-center justify-center cursor-pointer"
              :class="tab === x.k ? 'bg-black text-white ' : 'bg-white text-black '"
              @click="tab = x.k"
            >
              <span class="mt-0.5"
                >{{ x.label }} <span class="opacity-60">{{ x.n }}</span>
              </span>
            </button>
          </div>

          <div class="relative" ref="prEl">
            <button type="button" class="rounded-full shadow px-2.5 py-1 bg-white text-black cursor-pointer items-center justify-center flex space-x-2" @click="prOpen = !prOpen">
              <span class="top-px relative">{{ pr ? labelPriority(pr) : "Öncelik" }}</span>
              <UIcon
                v-if="pr"
                @click="
                  pr = '';
                  closePriority();
                "
                name="i-akar-icons-circle-x-fill"
                class="size-3 hover:opacity-50 transition"
              />
            </button>

            <div v-if="prOpen" class="absolute right-0 mt-1 min-w-24 rounded-lg bg-white overflow-hidden shadow-lg z-10 p-1">
              <button
                v-for="p in priorities"
                :key="p"
                type="button"
                class="w-full px-2 py-1 hover:bg-black/5 rounded transition cursor-pointer flex items-center justify-between"
                @click="pr = p"
              >
                <span>{{ labelPriority(p) }}</span>
                <UIcon v-if="pr === p" name="i-akar-icons-check" class="size-2.5 text-black/70" />
              </button>
            </div>
          </div>
        </div>

        <TransitionGroup name="shrink" tag="div" class="flex flex-col space-y-3 relative">
          <NuxtLink :to="`/ticket/${t.id}`" v-for="t in filteredTickets" :key="t.id" class="hover:bg-zinc-100 p-3 rounded-xl bg-white shadow transition flex space-x-2.5">
            <UTooltip :delay-duration="0" :text="`Durum: ${labelStatus(t.status)}`">
              <div
                class="size-4 text-white rounded-full flex shrink-0 items-center justify-center"
                :class="{
                  'bg-green-600': t.status === 'open',
                  'bg-amber-600': t.status === 'in_progress',
                  'bg-blue-600': t.status === 'resolved',
                  'bg-purple-600': t.status === 'closed',
                }"
              >
                <UIcon
                  :name="
                    t.status === 'closed'
                      ? 'i-akar-icons-circle-check-fill'
                      : t.status === 'in_progress'
                        ? 'i-akar-icons-circle-alert-fill'
                        : t.status === 'resolved'
                          ? 'i-akar-icons-circle-fill'
                          : 'i-akar-icons-radio-fill'
                  "
                  class="size-2.5 rounded-full"
                />
              </div>
            </UTooltip>
            <div class="flex flex-col space-y-2">
              <div class="flex space-x-2 items-start">
                <span class="line-clamp-2">{{ t.title }}</span>
                <p
                  class="inline-flex items-center px-1 text-[9px] rounded-full border"
                  :class="
                    t.priority === 'urgent'
                      ? ' border-red-500 bg-red-200 text-red-700'
                      : t.priority === 'high'
                        ? ' border-orange-500 bg-orange-200 text-orange-700'
                        : t.priority === 'medium'
                          ? ' border-blue-500 bg-blue-200 text-blue-700'
                          : ' border-slate-500 bg-slate-200 text-slate-700'
                  "
                >
                  <span class="tracking-wide font-semibold top-px relative">{{ labelPriority(t.priority) }}</span>
                </p>
              </div>
              <div class="flex items-center justify-between gap-4 text-black/50">
                <div class="flex items-center gap-2 whitespace-nowrap">
                  <UAvatar
                    :src="avatarUrl(t.created_by_user?.avatar_path)"
                    :alt="`${t.created_by_user?.first_name} ${t.created_by_user?.last_name}`"
                    size="3xs"
                    class="border border-black/5 shrink-0"
                  />
                  <div class="text-[11px] top-px relative">{{ t.created_by_user.first_name }} {{ t.created_by_user.last_name }}</div>
                  <span class="text-[7px] top-px relative">●</span>
                  <NuxtTime class="text-[11px] top-px relative" locale="tr-TR" :datetime="t.created_at" relative />
                </div>
                <div class="flex items-center gap-1.5">
                  <div v-if="t.comment_count > 0" class="items-center justify-center inline-flex space-x-0.5">
                    <UIcon name="i-akar-icons-chat-bubble" class="size-2.5 inline-flex" />
                    <span class="inline-flex text-[11px] mt-0.5">{{ t.comment_count }}</span>
                  </div>
                  <div v-if="t.attachment_count > 0" class="items-center justify-center inline-flex space-x-0.5">
                    <UIcon name="i-akar-icons-attach" class="size-2.5 inline-flex" />
                    <span class="inline-flex text-[11px] mt-0.5">{{ t.attachment_count }}</span>
                  </div>
                </div>
              </div>
            </div>
          </NuxtLink>
        </TransitionGroup>
      </div>
    </Transition>
  </section>
</template>

<style scoped>
.shrink-move,
.shrink-enter-active,
.shrink-leave-active {
  transition: all 0.5s cubic-bezier(0.55, 0, 0.1, 1);
}
.shrink-enter-from,
.shrink-leave-to {
  opacity: 0;
  transform: scale(0.75) translateY(25%);
}
.shrink-leave-active {
  position: absolute;
}
</style>
