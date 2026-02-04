<script setup lang="ts">
type Tab = "open" | "closed";
type Priority = "low" | "medium" | "high" | "urgent";

const user = useSupabaseUser();
const supabase = useSupabaseClient();
useSeoMeta({ title: "Raysdesk..." });

/* ---------------- list ---------------- */
const { data, pending } = useLazyFetch<{ tickets: any[] }>("/api/tickets", { query: { scope: "incoming" } });
const tickets = computed(() => data.value?.tickets ?? []);

/* ---------------- labels ---------------- */
const PRIORITY_LABEL: Record<Priority, string> = { low: "Düşük", medium: "Normal", high: "Yüksek", urgent: "Acil" };
const STATUS_LABEL: Record<string, string> = { open: "Açık", in_progress: "İşleniyor", resolved: "Tamamlandı", closed: "Kapandı" };
const PRIORITY_ORDER: Priority[] = ["low", "medium", "high", "urgent"];

const labelPriority = (v: string) => PRIORITY_LABEL[v as Priority] ?? v;
const labelStatus = (v: string) => STATUS_LABEL[v] ?? v;
const isOpen = (s: string) => s !== "closed";
const avatarUrl = (p?: string | null) => (p ? supabase.storage.from("user-avatars").getPublicUrl(p).data.publicUrl : "");

/* ---------------- filters ---------------- */
const tab = ref<Tab>("open");
const pr = ref<Priority | "">("");
const q = ref("");

const qLower = computed(() => q.value.trim().toLowerCase());
const match = (t: any, s: string) => {
  const u = t?.created_by_user;
  const hay = `${t?.title ?? ""} ${t?.description ?? ""} ${u?.first_name ?? ""} ${u?.last_name ?? ""} ${u?.email ?? ""}`.toLowerCase();
  return hay.includes(s);
};

const base = computed(() => {
  const s = qLower.value;
  const xs = pr.value ? tickets.value.filter((t) => t.priority === pr.value) : tickets.value;
  return s ? xs.filter((t) => match(t, s)) : xs;
});

const counts = computed(() => base.value.reduce((a, t) => (a[isOpen(t.status) ? "open" : "closed"]++, a), { open: 0, closed: 0 }));
const tabs = computed(
  () =>
    [
      counts.value.open ? { k: "open" as const, label: "Açık", n: counts.value.open } : null,
      counts.value.closed ? { k: "closed" as const, label: "Kapalı", n: counts.value.closed } : null,
    ].filter(Boolean) as { k: Tab; label: string; n: number }[],
);

watchEffect(() => {
  const { open, closed } = counts.value;
  if (tab.value === "open" && !open && closed) tab.value = "closed";
  if (tab.value === "closed" && !closed && open) tab.value = "open";
});

const priorities = computed(() => {
  const s = new Set<Priority>();
  for (const t of tickets.value) if (PRIORITY_ORDER.includes(t.priority as Priority)) s.add(t.priority as Priority);
  return PRIORITY_ORDER.filter((p) => s.has(p));
});

const filteredTickets = computed(() => base.value.filter((t) => (tab.value === "open" ? isOpen(t.status) : t.status === "closed")));

/* ---------------- detail ---------------- */
const selectedId = ref<string | number | null>(null);
const ticketUrl = computed(() => (selectedId.value ? `/api/tickets/${selectedId.value}` : ""));

const {
  data: ticketDetail,
  pending: ticketPending,
  error: ticketError,
  refresh: refreshTicket,
} = useLazyFetch<{ ticket: unknown | null }>(() => ticketUrl.value, { immediate: false, watch: false });

watch(selectedId, (id) => id && refreshTicket());

/* ---------------- priority menu (outside click) ---------------- */
const prOpen = ref(false);
const prEl = ref<HTMLElement | null>(null);

onMounted(() => {
  const onClick = (e: MouseEvent) => prOpen.value && prEl.value && !prEl.value.contains(e.target as Node) && (prOpen.value = false);
  document.addEventListener("click", onClick);
  onUnmounted(() => document.removeEventListener("click", onClick));
});
</script>

<template>
  <section v-if="!user" class="flex flex-col items-center">
    <p class="mb-3 text-black/50">basit ve sade bir talep yönetim sistemi.</p>
    <div class="flex items-center gap-2">
      <NuxtLink to="/login" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500">Giriş Yap</NuxtLink>
      <NuxtLink to="/register" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500">Kayıt Ol</NuxtLink>
    </div>
  </section>

  <Transition v-else name="page" mode="out-in">
    <div class="flex h-screen m-3 ml-0 border border-black/15 overflow-hidden rounded-2xl">
      <div v-if="pending" class="flex items-center justify-center w-full">Yükleniyor...</div>

      <div v-else class="flex min-w-0 w-full">
        <!-- left -->
        <aside class="w-80 space-y-2 pt-3 flex flex-col border-r overflow-auto border-black/15">
          <div class="flex w-full items-center px-3 space-x-2">
            <UInput
              v-model="q"
              placeholder="Talep ara…"
              class="border border-black/15 w-full rounded-full"
              :ui="{ trailing: 'pe-1', leadingIcon: 'size-3', base: 'mt-0.5' }"
              icon="i-akar-icons-search"
              size="sm"
              variant="none"
            >
              <template v-if="q" #trailing>
                <UButton color="neutral" variant="link" size="xs" icon="i-lucide-circle-x" aria-label="Clear input" @click="q = ''" />
              </template>
            </UInput>

            <div
              class="border border-black/15 size-8 shrink-0 rounded-full inline-flex items-center justify-center text-black/50 hover:bg-emerald-600 hover:text-white cursor-pointer transition"
              @click="useState('ticket-create-open', () => false).value = true"
            >
              <UIcon name="i-akar-icons-plus" class="size-4" />
            </div>
          </div>

          <div class="flex items-center justify-between px-3 text-[11px]">
            <div class="flex space-x-2">
              <button
                v-for="x in tabs"
                :key="x.k"
                type="button"
                class="px-2.5 py-1 border border-black/15 rounded-full inline-flex items-center justify-center cursor-pointer"
                :class="tab === x.k ? 'bg-black/5' : ''"
                @click="tab = x.k"
              >
                <span class="mt-0.5"
                  >{{ x.label }} <span class="opacity-60">{{ x.n }}</span></span
                >
              </button>
            </div>

            <div class="relative" ref="prEl">
              <button type="button" class="rounded-full px-2.5 py-1 border border-black/15 cursor-pointer flex items-center gap-2" @click="prOpen = !prOpen">
                <span
                  v-if="pr"
                  class="size-2 rounded-full"
                  :class="pr === 'urgent' ? 'bg-red-500' : pr === 'high' ? 'bg-orange-500' : pr === 'medium' ? 'bg-blue-500' : 'bg-slate-500'"
                />
                <span class="mt-0.5" :class="pr ? 'text-black/80' : ''">{{ pr ? labelPriority(pr) : "Öncelik" }}</span>

                <UIcon
                  v-if="pr"
                  name="i-akar-icons-circle-x-fill"
                  class="size-3 hover:opacity-50 transition"
                  @click.stop="
                    pr = '';
                    prOpen = false;
                  "
                />
              </button>

              <div v-if="prOpen" class="absolute right-0 mt-1 min-w-24 rounded-lg bg-white overflow-hidden shadow-lg z-10 p-1">
                <button
                  v-for="p in priorities"
                  :key="p"
                  type="button"
                  class="w-full px-2 py-1 hover:bg-black/5 rounded transition cursor-pointer flex items-center justify-between"
                  @click="
                    pr = p;
                    prOpen = false;
                  "
                >
                  <span class="inline-flex items-center gap-2">
                    <span class="size-2 rounded-full" :class="p === 'urgent' ? 'bg-red-500' : p === 'high' ? 'bg-orange-500' : p === 'medium' ? 'bg-blue-500' : 'bg-slate-500'" />
                    <span class="mt-px">{{ labelPriority(p) }}</span>
                  </span>
                  <UIcon v-if="pr === p" name="i-akar-icons-check" class="size-2.5 text-black/70" />
                </button>
              </div>
            </div>
          </div>

          <TransitionGroup name="shrink" tag="div" class="flex flex-col relative">
            <button
              v-for="t in filteredTickets"
              :key="t.id"
              type="button"
              class="hover:bg-black/5 p-3 border-t last:border-b border-black/15 transition flex space-x-2.5 text-left"
              :class="selectedId === t.id ? 'bg-black/5' : ''"
              @click="selectedId = t.id"
            >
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
                    class="size-2.5"
                  />
                </div>
              </UTooltip>

              <div class="flex flex-col space-y-2 flex-1 min-w-0">
                <div class="flex space-x-2 items-start justify-between gap-2">
                  <span class="line-clamp-2 min-w-0">{{ t.title }}</span>
                  <span
                    class="inline-flex items-center px-1 text-[9px] rounded-full border shrink-0"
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
                  </span>
                </div>

                <div class="flex items-center justify-between gap-4 text-black/50">
                  <div class="flex items-center gap-2 whitespace-nowrap">
                    <UAvatar
                      :src="avatarUrl(t.created_by_user?.avatar_path)"
                      :alt="`${t.created_by_user?.first_name} ${t.created_by_user?.last_name}`"
                      size="3xs"
                      class="border border-black/5 shrink-0"
                    />
                    <div class="text-[11px] top-px relative">{{ t.created_by_user?.first_name }} {{ t.created_by_user?.last_name }}</div>
                    <span class="text-[7px] top-px relative">●</span>
                    <NuxtTime class="text-[11px] top-px relative" locale="tr-TR" :datetime="t.created_at" relative />
                  </div>

                  <div class="flex items-center gap-1.5">
                    <div v-if="t.comment_count > 0" class="inline-flex items-center space-x-0.5">
                      <UIcon name="i-akar-icons-chat-bubble" class="size-2.5" />
                      <span class="text-[11px] mt-0.5">{{ t.comment_count }}</span>
                    </div>
                    <div v-if="t.attachment_count > 0" class="inline-flex items-center space-x-0.5">
                      <UIcon name="i-akar-icons-attach" class="size-2.5" />
                      <span class="text-[11px] mt-0.5">{{ t.attachment_count }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </button>
          </TransitionGroup>
        </aside>

        <!-- right -->
        <main class="flex-1 min-w-0 h-screen overflow-hidden">
          <div v-if="!tickets.length" class="flex flex-col items-center justify-center space-y-3 text-black/50 h-full">
            <UIcon name="i-akar-icons-open-envelope" class="size-6" /><span>Henüz talep yok</span>
          </div>

          <div v-else class="h-full p-4 overflow-auto">
            <div v-if="!selectedId" class="text-black/50">Bir talep seç.</div>
            <div v-else-if="ticketPending" class="text-black/50">Yükleniyor...</div>
            <div v-else-if="ticketError" class="text-red-600">Detay yüklenemedi.</div>
            <pre v-else class="text-[11px] leading-relaxed bg-black/5 rounded-lg p-3 overflow-auto">{{ JSON.stringify(ticketDetail?.ticket ?? null, null, 2) }}</pre>
          </div>
        </main>
      </div>
    </div>
  </Transition>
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
