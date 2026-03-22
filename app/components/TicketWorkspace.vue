<script setup lang="ts">
const { me } = useWorkspace();
const { tickets, selectedId, detail, setSelectedId, useTicketsList, useTicketDetail } = useTickets();
const route = useRoute();
const router = useRouter();

/* ---------------- list ---------------- */
const ticketsList = useTicketsList();
const listPending = computed(() => ticketsList.pending.value);

const routeTicketId = computed(() => {
  const raw = route.query.ticket;
  if (!raw) return null;
  return String(Array.isArray(raw) ? raw[0] : raw);
});

if (selectedId.value !== routeTicketId.value) {
  setSelectedId(routeTicketId.value);
}

const { pending: ticketPending } = useTicketDetail();

watch(routeTicketId, (id) => {
  if (selectedId.value === id) return;
  setSelectedId(id);
});

const selectTicket = (id: string | number) => {
  const next = String(id);
  if (selectedId.value !== next) setSelectedId(next);
  if (routeTicketId.value === next) return;
  router.replace({ query: { ...route.query, ticket: next } });
};

const ticketCreateOpen = useState<boolean>("ticket-create-open", () => false);
const openTicketModal = () => (ticketCreateOpen.value = true);

/* ---------------- helpers ---------------- */
const PRIORITY_LABEL: Record<TicketPriority, string> = { low: "Düşük", medium: "Normal", high: "Yüksek", urgent: "Acil" };
const PRIORITY_ORDER: TicketPriority[] = ["low", "medium", "high", "urgent"];

const labelPriority = (v: string) => PRIORITY_LABEL[v as TicketPriority] ?? v;
const STATUS_LABEL: Record<TicketWorkspaceTab, string> = {
  all: "Tüm talepler",
  open: "Açık",
  in_progress: "İşleniyor",
  resolved: "Tamamlandı",
  closed: "Kapalı",
};
const STATUS_KEYS: TicketStatus[] = ["open", "in_progress", "resolved", "closed"];

const prPill = (p: TicketPriority) =>
  p === "urgent"
    ? "border-red-500 bg-red-200 text-red-700"
    : p === "high"
      ? "border-orange-500 bg-orange-200 text-orange-700"
      : p === "medium"
        ? "border-blue-500 bg-blue-200 text-blue-700"
        : "border-slate-500 bg-slate-200 text-slate-700";

const stDot = (s: string) => (s === "open" ? "bg-green-600" : s === "in_progress" ? "bg-yellow-600" : s === "resolved" ? "bg-blue-600" : "bg-purple-600");
const stIcon = (s: string) =>
  s === "closed" ? "i-akar-icons-check" : s === "in_progress" ? "i-akar-icons-bell" : s === "resolved" ? "i-akar-icons-triangle-right-fill" : "i-akar-icons-radio";
const tabIcon = (s: TicketWorkspaceTab) => (s === "all" ? "i-akar-icons-inbox" : stIcon(s));
const tabBg = (s: TicketWorkspaceTab) =>
  s === "all" ? "bg-zinc-600" : s === "open" ? "bg-green-600" : s === "in_progress" ? "bg-yellow-600" : s === "resolved" ? "bg-blue-600" : "bg-purple-600";

/* ---------------- filters ---------------- */
const tab = ref<TicketWorkspaceTab | null>("all");
const pr = ref<TicketPriority | "">("");
const q = ref("");
const mineOnly = ref(false);
const hasFilters = computed(() => Boolean(pr.value) || mineOnly.value);
const clearFilters = () => {
  pr.value = "";
  mineOnly.value = false;
};

const base = computed(() => {
  const s = q.value.trim().toLowerCase();
  const xs = pr.value ? tickets.value.filter((t) => t.priority === pr.value) : tickets.value;
  const ys = mineOnly.value ? xs.filter((t) => t.created_by === me.value?.auth_user_id) : xs;
  if (!s) return ys;
  return ys.filter((t) => {
    const u = t?.created_by_user;
    return `${t?.title ?? ""} ${t?.description ?? ""} ${u?.first_name ?? ""} ${u?.last_name ?? ""} ${u?.email ?? ""}`.toLowerCase().includes(s);
  });
});

const tabs = computed(() =>
  ["all", ...STATUS_KEYS].map((k) => ({
    k: k as TicketWorkspaceTab,
    label: STATUS_LABEL[k as TicketWorkspaceTab],
  })),
);

const priorities = computed(() => {
  const s = new Set<TicketPriority>();
  for (const t of tickets.value) if (PRIORITY_ORDER.includes(t.priority as TicketPriority)) s.add(t.priority as TicketPriority);
  return PRIORITY_ORDER.filter((p) => s.has(p));
});

const filteredTickets = computed(() => {
  if (!tab.value) return base.value;
  if (tab.value === "all") return q.value.trim() ? base.value : base.value.filter((t) => t.status !== "closed");
  return base.value.filter((t) => t.status === tab.value);
});

const hasTickets = computed(() => tickets.value.length > 0);

const emptyTitle = computed(() => {
  if (!tickets.value.length) return "Henüz talep yok";
  if (q.value.trim() || hasFilters.value) return "Eşleşen talep bulunamadı";
  if (tab.value === "all") return "Aktif talep yok";
  if (tab.value) return `${STATUS_LABEL[tab.value]} talep yok`;
  return "Gösterilecek talep yok";
});

const emptyDescription = computed(() => {
  if (!tickets.value.length) return "İlk talep oluşturulduğunda burada listelenecek.";
  if (q.value.trim() || hasFilters.value) return "Arama veya filtreleri değiştirip tekrar deneyin.";
  if (tab.value === "all") return "Açık veya devam eden talepler burada görünecek.";
  if (tab.value) return "Bu durumdaki talepler burada listelenecek.";
  return "Bu görünümde listelenecek kayıt bulunmuyor.";
});
</script>

<template>
  <Transition name="page" mode="out-in">
    <div class="flex h-full w-full">
      <!-- LEFT -->
      <aside class="w-80 flex flex-col border-r overflow-auto border-black/15">
        <div class="p-3 flex flex-col">
          <!-- Top Bar -->
          <div class="flex space-x-2 mb-3 items-center justify-between">
            <div class="text-sm">Talepler</div>
            <div class="flex space-x-2">
              <button
                type="button"
                class="size-6 shrink-0 rounded-full inline-flex items-center justify-center hover:bg-emerald-600 hover:text-white cursor-pointer transition"
                @click="openTicketModal"
              >
                <UIcon name="i-akar-icons-circle-plus" class="size-4" />
              </button>
              <div v-if="hasTickets" class="relative">
                <UPopover :content="{ side: 'bottom', align: 'end', sideOffset: 6 }">
                  <button
                    type="button"
                    class="size-6 shrink-0 rounded-full inline-flex items-center justify-center hover:bg-emerald-600 hover:text-white cursor-pointer transition"
                    :class="hasFilters ? 'bg-emerald-600 text-white' : ''"
                  >
                    <UIcon name="i-akar-icons-more-vertical" class="size-4" />
                  </button>

                  <template #content>
                    <div class="min-w-44 space-y-2 p-2">
                      <div class="flex items-center justify-between px-1">
                        <span class="text-[10px] uppercase tracking-wide text-black/40">Öncelik</span>
                        <select v-model="pr" class="text-[11px] border border-black/10 rounded px-1.5 py-0.5">
                          <option value="">Hepsi</option>
                          <option v-for="p in priorities" :key="p" :value="p">{{ labelPriority(p) }}</option>
                        </select>
                      </div>

                      <label class="flex items-center justify-between px-2 py-1 cursor-pointer">
                        <span class="text-[11px]">Benim taleplerim</span>
                        <USwitch v-model="mineOnly" size="xs" />
                      </label>
                    </div>
                  </template>
                </UPopover>

                <button
                  v-if="hasFilters"
                  type="button"
                  class="absolute -right-1 -top-1 inline-flex items-center justify-center rounded-full text-red-600 bg-white hover:text-red-400"
                  @click="clearFilters"
                >
                  <UIcon name="i-akar-icons-circle-x-fill" class="size-3" />
                </button>
              </div>
            </div>
          </div>
          <div v-if="hasTickets" class="space-y-3">
            <UInput
              v-model="q"
              placeholder="Talep ara…"
              class="bg-black/5 w-full rounded-full"
              :ui="{ trailing: 'pe-1', leadingIcon: 'size-3', base: 'mt-0.5 py-1' }"
              icon="i-akar-icons-search"
              size="sm"
              variant="none"
            >
              <template v-if="q" #trailing>
                <UButton color="neutral" variant="link" size="xs" icon="i-akar-icons-x-small" aria-label="Clear input" @click="q = ''" />
              </template>
            </UInput>
            <div class="flex space-x-2">
              <!--Tabs-->
              <button
                v-for="x in tabs"
                :key="x.k"
                type="button"
                class="status-tab px-1.5 py-1.25 border border-black/5 rounded-full inline-flex items-center justify-center cursor-pointer duration-200"
                :class="`${tabBg(x.k)} ${tab === x.k ? 'is-active' : ''}`"
                @click="tab = tab === x.k ? null : x.k"
              >
                <span class="inline-flex items-center text-white">
                  <UIcon :name="tabIcon(x.k)" class="size-3.5" />
                  <span class="tab-label"
                    ><span class="px-1.25 pr-0.5 flex relative top-px">{{ x.label }}</span></span
                  >
                </span>
              </button>
            </div>
          </div>
        </div>

        <!-- Ticket List -->
        <div v-if="listPending && !tickets.length" class="flex flex-col relative">
          <div v-for="i in 5" :key="i" class="p-3 border-t last:border-b border-black/15 flex gap-2.5">
            <span class="size-4 rounded-full shrink-0 bg-black/10 animate-pulse"></span>

            <div class="flex flex-1 flex-col gap-2 min-w-0">
              <div class="flex items-start justify-between gap-2">
                <div class="flex flex-1 flex-col gap-1.5">
                  <span class="h-3.5 w-full rounded bg-black/10 animate-pulse"></span>
                  <span class="h-3.5 w-2/3 rounded bg-black/10 animate-pulse"></span>
                </div>
                <span class="h-5 w-12 rounded-full bg-black/10 animate-pulse shrink-0"></span>
              </div>

              <div class="flex items-center justify-between gap-4">
                <div class="flex items-center gap-2 w-40">
                  <span class="size-5 rounded-full shrink-0 bg-black/10 animate-pulse"></span>
                  <span class="h-3 w-full rounded bg-black/10 animate-pulse"></span>
                </div>

                <div class="flex items-center gap-2 w-14 justify-end">
                  <span class="h-3 w-5 rounded bg-black/10 animate-pulse"></span>
                  <span class="h-3 w-5 rounded bg-black/10 animate-pulse"></span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-else-if="!filteredTickets.length" class="flex flex-col items-center justify-center px-6 py-10 text-center">
          <UIcon name="i-akar-icons-inbox" class="size-7 text-black/20 mb-3" />
          <p class="text-sm text-zinc-900">{{ emptyTitle }}</p>
          <p class="leading-5 text-black/45 max-w-52 mt-1">{{ emptyDescription }}</p>
        </div>

        <TransitionGroup v-else name="shrink" tag="div" class="flex flex-col relative">
          <button
            v-for="t in filteredTickets"
            :key="t.id"
            type="button"
            class="p-3 border-t last:border-b border-black/15 hover:bg-black/5 transition flex gap-2.5 text-left"
            :class="String(selectedId ?? '') === String(t.id) ? 'bg-black/5' : ''"
            @click="!t.__creating && selectTicket(t.id)"
          >
            <div class="size-4 text-white rounded-full flex shrink-0 items-center justify-center" :class="stDot(t.status)">
              <UIcon :name="stIcon(t.status)" class="size-2.5" />
            </div>

            <div class="flex flex-col space-y-2 flex-1 min-w-0">
              <div class="flex items-start justify-between gap-2">
                <span v-if="!t.__creating" class="line-clamp-2 min-w-0">
                  {{ t.title }} <span class="text-black/50">#{{ t.number }}</span>
                </span>
                <div v-else class="flex flex-1 flex-col gap-1">
                  <span class="h-3.5 w-full rounded bg-black/10 animate-pulse"></span>
                  <span class="h-3.5 w-1/2 rounded bg-black/10 animate-pulse"></span>
                </div>
                <span class="inline-flex items-center px-1 text-[9px] rounded-full border shrink-0" :class="prPill(t.priority)">
                  <span class="tracking-wide font-semibold top-px relative">{{ labelPriority(t.priority) }}</span>
                </span>
              </div>

              <div class="flex items-center justify-between gap-4 text-black/50">
                <div class="flex items-center gap-2 whitespace-nowrap">
                  <AppAvatar
                    :path="t.created_by_user?.avatar_path"
                    :name="`${t.created_by_user?.first_name ?? ''} ${t.created_by_user?.last_name ?? ''}`.trim()"
                    size="3xs"
                    class="shrink-0"
                  />
                  <div class="text-[11px] top-px relative">{{ t.created_by_user?.first_name }} {{ t.created_by_user?.last_name }}</div>
                  <span class="text-[7px] top-px relative">●</span>
                  <NuxtTime class="text-[11px] top-px relative" locale="tr-TR" :datetime="t.created_at" relative />
                </div>

                <div class="flex items-center gap-1.5">
                  <div v-if="t.comment_count > 0" class="inline-flex items-center gap-1">
                    <UIcon name="i-akar-icons-chat-bubble" class="size-2.5" />
                    <span class="text-[11px] mt-0.5">{{ t.comment_count }}</span>
                  </div>
                  <div v-if="t.attachment_count > 0" class="inline-flex items-center gap-1">
                    <UIcon name="i-akar-icons-attach" class="size-2.5" />
                    <span class="text-[11px] mt-0.5">{{ t.attachment_count }}</span>
                  </div>
                </div>
              </div>
            </div>
          </button>
        </TransitionGroup>
      </aside>

      <!-- RIGHT -->
      <TicketDetailPanel :pending="ticketPending" :ticket="detail" />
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
.status-tab .tab-label {
  max-width: 0;
  opacity: 0;
  overflow: hidden;
  white-space: nowrap;
  transition:
    max-width 0.25s ease,
    opacity 0.2s ease,
    margin-left 0.25s ease;
}
.status-tab.is-active .tab-label {
  max-width: 120px;
  opacity: 1;
}
</style>
