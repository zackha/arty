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
const PRIORITY_ORDER: TicketPriority[] = ["low", "medium", "high", "urgent"];
const STATUS_KEYS: TicketStatus[] = ["open", "in_progress", "resolved", "closed"];
const PRIORITY_META = {
  low: { label: "Düşük", icon: "", tone: "text-black/40" },
  medium: { label: "Normal", icon: "", tone: "text-black/40" },
  high: { label: "Yüksek", icon: "chart.bar.fill", tone: "text-black/40" },
  urgent: { label: "Acil", icon: "exclamationmark.circle.fill", tone: "text-red-700" },
} as const satisfies Record<TicketPriority, { label: string; icon: string; tone: string }>;

const STATUS_META = {
  all: { label: "Tüm talepler", icon: "archivebox", tone: "text-zinc-600 bg-zinc-100", tab: "bg-zinc-600" },
  open: { label: "Açık", icon: "smallcircle.filled.circle", tone: "text-green-700 bg-green-100", tab: "bg-green-600" },
  in_progress: { label: "İşleniyor", icon: "clock.fill", tone: "text-amber-600 bg-amber-100", tab: "bg-amber-600" },
  resolved: { label: "Tamamlandı", icon: "checkmark.circle", tone: "text-blue-700 bg-blue-100", tab: "bg-blue-600" },
  closed: { label: "Kapalı", icon: "checkmark.circle.fill", tone: "text-purple-700 bg-purple-100", tab: "bg-purple-600" },
} as const satisfies Record<TicketWorkspaceTab, { label: string; icon: string; tone: string; tab: string }>;

const statusMeta = (value?: string | null) => STATUS_META[(value ?? "all") as TicketWorkspaceTab] ?? STATUS_META.all;
const labelPriority = (v: string) => PRIORITY_META[v as TicketPriority]?.label ?? v;
const iconPriority = (v: string) => PRIORITY_META[v as TicketPriority]?.icon ?? PRIORITY_META.low.icon;
const prPill = (p: TicketPriority) => PRIORITY_META[p].tone;
const stDot = (s?: string | null) => statusMeta(s).tone;
const stIcon = (s?: string | null) => statusMeta(s).icon;
const tabIcon = (s: TicketWorkspaceTab) => statusMeta(s).icon;
const tabBg = (s: TicketWorkspaceTab) => statusMeta(s).tab;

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
    label: STATUS_META[k as TicketWorkspaceTab].label,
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

const activeStatus = computed(() => statusMeta(tab.value));

const hasTickets = computed(() => tickets.value.length > 0);

const emptyTitle = computed(() => {
  if (!tickets.value.length) return "Henüz talep yok";
  if (q.value.trim() || hasFilters.value) return "Eşleşen talep bulunamadı";
  if (tab.value === "all") return "Aktif talep yok";
  if (tab.value) return `${activeStatus.value.label} talep yok`;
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
      <aside class="flex w-md flex-col overflow-auto border-r border-black/15">
        <div class="flex flex-col p-4">
          <!-- Top Bar -->
          <div class="mb-3 flex items-center justify-between space-x-2">
            <div class="text-[22px] font-normal">Talepler</div>
            <div class="flex space-x-2">
              <button
                type="button"
                class="hover:bg-desert-storm-50 inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition"
                @click="openTicketModal">
                <SfIcon name="plus.circle" weight="medium" class="size-6 text-black" />
              </button>
              <div v-if="hasTickets" class="relative">
                <UPopover :content="{ side: 'bottom', align: 'end', sideOffset: 6 }">
                  <button
                    type="button"
                    class="hover:bg-desert-storm-50 inline-flex size-10 shrink-0 rotate-90 cursor-pointer items-center justify-center rounded-full transition"
                    :class="hasFilters ? 'bg-emerald-600 text-white' : ''">
                    <SfIcon name="ellipsis" weight="medium" class="size-5 text-black" />
                  </button>

                  <template #content>
                    <div class="min-w-44 space-y-2 p-2">
                      <div class="flex items-center justify-between px-1">
                        <span class="text-[10px] text-black/40 uppercase">Öncelik</span>
                        <select v-model="pr" class="rounded border border-black/10 px-1.5 py-0.5 text-[11px]">
                          <option value="">Hepsi</option>
                          <option v-for="p in priorities" :key="p" :value="p">{{ labelPriority(p) }}</option>
                        </select>
                      </div>

                      <label class="flex cursor-pointer items-center justify-between px-2 py-1">
                        <span class="text-[11px]">Benim taleplerim</span>
                        <USwitch v-model="mineOnly" size="xs" />
                      </label>
                    </div>
                  </template>
                </UPopover>

                <button
                  v-if="hasFilters"
                  type="button"
                  class="absolute -top-1 -right-1 inline-flex items-center justify-center rounded-full bg-white text-red-600 hover:text-red-400"
                  @click="clearFilters">
                  <UIcon name="i-akar-icons-circle-x-fill" class="size-3" />
                </button>
              </div>
            </div>
          </div>
          <div v-if="hasTickets" class="space-y-3">
            <UInput
              v-model="q"
              placeholder="Talep ara ya da yeni talep oluştur"
              class="bg-desert-storm-50 w-full rounded-full"
              :ui="{ trailing: 'pe-1', leading: 'ps-4', base: 'py-2 placeholder:text-black/60 placeholder:text-sm' }"
              size="xl"
              variant="none">
              <template #leading>
                <SfIcon name="magnifyingglass" weight="medium" class="size-4 text-black/60" />
              </template>
              <template v-if="q" #trailing>
                <div @click="q = ''" class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-black/60 transition hover:bg-black/10 hover:text-black">
                  <SfIcon name="xmark" weight="medium" class="size-3.5" />
                </div>
              </template>
            </UInput>
            <div class="flex space-x-2">
              <!--Tabs-->
              <button
                v-for="x in tabs"
                :key="x.k"
                type="button"
                class="status-tab button inline-flex cursor-pointer items-center justify-center rounded-full border border-black/10 px-2 py-1.25 duration-200"
                :class="`${tabBg(x.k)} ${tab === x.k ? 'is-active' : ''}`"
                @click="tab = tab === x.k ? null : x.k">
                <span class="inline-flex items-center font-semibold text-white">
                  <SfIcon :name="tabIcon(x.k)" weight="medium" class="size-3.5" />
                  <span class="tab-label">
                    <span class="flex pr-0.5 pl-1.5">{{ x.label }}</span>
                  </span>
                </span>
              </button>
            </div>
          </div>
        </div>

        <!-- Ticket List -->
        <div v-if="listPending && !tickets.length" class="relative flex flex-col">
          <div v-for="i in 5" :key="i" class="flex gap-2.5 border-t border-black/15 p-3 last:border-b">
            <span class="size-4 shrink-0 animate-pulse rounded-full bg-black/10"></span>

            <div class="flex min-w-0 flex-1 flex-col gap-2">
              <div class="flex items-start justify-between gap-2">
                <div class="flex flex-1 flex-col gap-1.5">
                  <span class="h-3.5 w-full animate-pulse rounded bg-black/10"></span>
                  <span class="h-3.5 w-2/3 animate-pulse rounded bg-black/10"></span>
                </div>
                <span class="h-5 w-12 shrink-0 animate-pulse rounded-full bg-black/10"></span>
              </div>

              <div class="flex items-center justify-between gap-4">
                <div class="flex w-40 items-center gap-2">
                  <span class="size-5 shrink-0 animate-pulse rounded-full bg-black/10"></span>
                  <span class="h-3 w-full animate-pulse rounded bg-black/10"></span>
                </div>

                <div class="flex w-14 items-center justify-end gap-2">
                  <span class="h-3 w-5 animate-pulse rounded bg-black/10"></span>
                  <span class="h-3 w-5 animate-pulse rounded bg-black/10"></span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-else-if="!filteredTickets.length" class="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div :class="activeStatus.tone" class="inline-flex size-22 items-center justify-center rounded-full">
            <SfIcon :name="activeStatus.icon" weight="medium" class="size-12" />
          </div>
          <p class="mt-6 text-2xl font-bold">{{ emptyTitle }}</p>
          <p class="mt-2">{{ emptyDescription }}</p>
          <button
            v-if="q.trim() || hasFilters || tab !== 'all'"
            type="button"
            class="mt-2 cursor-pointer text-sm font-medium transition"
            @click="
              tab = 'all';
              q = '';
              clearFilters();
            ">
            Tüm talepleri göster
          </button>
        </div>

        <TransitionGroup v-else name="shrink" tag="div" class="relative flex flex-col">
          <div
            v-for="t in filteredTickets"
            :key="t.id"
            @click="!t.__creating && selectTicket(t.id)"
            class="hover:bg-desert-storm-50 border-desert-storm-100 flex w-full cursor-pointer gap-2.5 border-t px-4 py-5 pe-4.5 transition last:border-b"
            :class="String(selectedId ?? '') === String(t.id) ? 'bg-desert-storm-50' : ''">
            <SfIcon :class="stDot(t.status)" :name="stIcon(t.status)" weight="medium" class="-mt-px size-5.5" />
            <div class="flex min-w-0 flex-1 flex-col space-y-1 text-left">
              <div class="flex items-start justify-between gap-2">
                <span v-if="!t.__creating" class="min-w-0 flex-1 font-semibold">
                  <span>{{ t.title }}</span>
                </span>
                <div v-else class="flex flex-1 flex-col gap-1">
                  <span class="h-3.5 w-full animate-pulse rounded bg-black/10"></span>
                  <span class="h-3.5 w-1/2 animate-pulse rounded bg-black/10"></span>
                </div>
                <div class="flex h-5 shrink-0 items-center space-x-2.5">
                  <div v-if="t.attachment_count > 0" class="inline-flex items-center gap-1">
                    <SfIcon name="paperclip" weight="medium" class="size-3.5 text-black/40" />
                  </div>
                  <div v-if="t.comment_count > 0" class="inline-flex items-center gap-1">
                    <SfIcon name="ellipsis.bubble" weight="medium" class="size-3.5 text-black/40" />
                    <span class="text-black/40">{{ t.comment_count }}</span>
                  </div>
                  <SfIcon v-if="t.priority === 'urgent'" :name="iconPriority(t.priority)" :class="prPill(t.priority)" weight="medium" class="size-4" />
                </div>
              </div>

              <div class="flex items-center justify-between gap-4 text-xs font-medium text-black/50">
                <div class="flex items-center gap-1.75 whitespace-nowrap">
                  <span class="text-black/50">#{{ t.number }}</span>
                  <span class="text-[3px]">●</span>
                  <div>{{ t.created_by_user?.first_name }} {{ t.created_by_user?.last_name }}</div>
                  <span class="text-[3px]">●</span>
                  <NuxtTime locale="tr-TR" :datetime="t.created_at" relative />
                  <!--<template v-if="t.assigned_to_user && t.assigned_to !== me?.auth_user_id">
                    <span class="text-[3px]">●</span>
                    <AppAvatar :path="t.assigned_to_user.avatar_path" :name="`${t.assigned_to_user.first_name ?? ''} ${t.assigned_to_user.last_name ?? ''}`.trim()" size="3xs" />
                  </template>-->
                </div>
              </div>
            </div>
          </div>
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

<style lang="postcss" scoped>
.button {
  box-shadow:
    inset 0.5px 0.5px 1px 0px rgba(255, 255, 255, 0.1),
    inset -0.5px -0.5px 1px 0px rgba(0, 0, 0, 0.1),
    rgba(0, 0, 0, 0.2) 0px 3px 10px -5px;
  @apply flex items-center rounded-full bg-white/10 px-2 py-2 text-white backdrop-blur-sm transition-all;
  &:active {
    @apply scale-95;
  }
  &:hover {
    @apply bg-white/30;
  }
}
</style>
