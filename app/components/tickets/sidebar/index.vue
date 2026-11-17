<script setup lang="ts">
const { me, users, teams } = useWorkspace();
const { list, listLoading, loadingMore, reload, useList } = useTickets();

useList();
const listView = useTemplateRef("listView");

// Sidebar sekme değişince yeniden oluşur ama liste çekildiği filtrelerle kalır (fetchParams); kontroller de aynı kalsın diye state'te.
const statuses = useState<TicketStatus[]>("tickets:filter:statuses", () => []);
const priority = useState<TicketPriority[]>("tickets:filter:priority", () => []);
const query = useState("tickets:filter:query", () => "");
const creatorIds = useState<string[]>("tickets:filter:creatorIds", () => []);
const teamIds = useState<string[]>("tickets:filter:teamIds", () => []);
const assigneeIds = useState<string[]>("tickets:filter:assigneeIds", () => []);
const unread = useState("tickets:filter:unread", () => false);

const myId = computed(() => me.value?.auth_user_id ?? null);

// Filtre dropdown'unda gösterilecek takımlar.
// "Sorumlu olduğum takımlardaki kullanıcıların" üyesi olduğu TÜM takımlar.
// Sebep: ticket "p_team_ids" filtresi "o takımın üyesi olan kişilere atanmış talepler"
// anlamına gelir. Sorumlu olduğum kişiler birden çok takımda olabileceği için
// hepsi filtre seçeneği olmalı.
const supervisedTeams = computed(() => {
  if (!myId.value) return [];

  const supervisedUserIds = new Set<string>();
  for (const team of teams.value) {
    if (!team.supervisors.some((s) => s.auth_user_id === myId.value)) continue;
    for (const m of team.members) supervisedUserIds.add(m.auth_user_id);
    for (const s of team.supervisors) supervisedUserIds.add(s.auth_user_id);
  }
  if (!supervisedUserIds.size) return [];

  return teams.value.filter((t) => t.members.some((m) => supervisedUserIds.has(m.auth_user_id)) || t.supervisors.some((s) => supervisedUserIds.has(s.auth_user_id)));
});

const buildParams = (q = query.value) => {
  const trimmed = q.trim();
  const numMatch = trimmed.match(/^#(\d+)$/);
  return {
    search: numMatch ? "" : trimmed.startsWith("#") ? trimmed.slice(1) : q,
    number: numMatch ? parseInt(numMatch[1]!) : undefined,
    statuses: statuses.value.length ? statuses.value : null,
    priorities: priority.value.length ? priority.value : undefined,
    creatorIds: creatorIds.value.length ? creatorIds.value : undefined,
    assigneeIds: assigneeIds.value.length ? assigneeIds.value : undefined,
    teamIds: teamIds.value.length ? teamIds.value : undefined,
    unread: unread.value,
  };
};

// Filtre değişince reload. Initial fetch zaten useList() tarafından yapılıyor;
// immediate: true ikinci paralel fetch'e neden oluyordu.
watch([statuses, priority, creatorIds, teamIds, assigneeIds, unread], () => reload(buildParams()));

// Arama 300ms debounce — clearAll sırasında yeni timer açılmasını engeller
let queryTimer: ReturnType<typeof setTimeout> | null = null;
let clearing = false;
watch(query, (q) => {
  if (clearing) return;
  if (queryTimer !== null) clearTimeout(queryTimer);
  queryTimer = setTimeout(() => {
    queryTimer = null;
    reload(buildParams(q));
  }, 300);
});

const allUsers = computed(() => {
  const seen = new Set<string>();
  const out: { id: string; name: string; user: WorkspaceUser; isMe: boolean }[] = [];
  for (const u of [...users.value, ...(me.value ? [me.value] : [])]) {
    if (!u.auth_user_id || seen.has(u.auth_user_id)) continue;
    seen.add(u.auth_user_id);
    out.push({
      id: u.auth_user_id,
      name: personName(u) || u.auth_user_id,
      user: u,
      isMe: u.auth_user_id === myId.value,
    });
  }
  return out;
});

// Okunmamış hariç: tek başına seçiliyken boş liste kendi ekranını gösterir
const isNarrowed = computed(
  () =>
    Boolean(query.value.trim()) ||
    statuses.value.length > 0 ||
    priority.value.length > 0 ||
    creatorIds.value.length > 0 ||
    teamIds.value.length > 0 ||
    assigneeIds.value.length > 0,
);

// Bekleyen debounce'u iptal eder, [statuses,...] watcher tek seferinde reload tetikler
const clearAll = () => {
  clearing = true;
  if (queryTimer !== null) {
    clearTimeout(queryTimer);
    queryTimer = null;
  }
  statuses.value = [];
  priority.value = [];
  creatorIds.value = [];
  teamIds.value = [];
  assigneeIds.value = [];
  unread.value = false;
  query.value = "";
  nextTick(() => {
    clearing = false;
  });
};
</script>

<template>
  <aside class="flex w-[clamp(20rem,30vw,32rem)] shrink-0 flex-col overflow-hidden border-r border-black/15">
    <div class="shrink-0 px-5 pt-3 pb-3">
      <TicketsSidebarHeader />

      <div class="space-y-2.5">
        <UiSearchInput v-model="query" placeholder="Talep ara veya #numara ile git" />
        <TicketsSidebarTabs
          v-model:statuses="statuses"
          v-model:priority="priority"
          v-model:creatorIds="creatorIds"
          v-model:teamIds="teamIds"
          v-model:assigneeIds="assigneeIds"
          v-model:unread="unread"
          :users="allUsers"
          :supervised-teams="supervisedTeams" />
      </div>
    </div>

    <!-- An empty list is centred in everything under the filters, the download bar included, as WhatsApp does -->
    <div class="relative flex min-h-0 flex-1 flex-col justify-end">
      <TicketsSidebarEmpty
        v-if="!listLoading && !list.length"
        class="absolute inset-0"
        :is-filtered="unread || isNarrowed"
        :unread-only="unread && !isNarrowed"
        :on-clear="clearAll" />

      <!-- Closed tickets page in some twenty rows before the end (a page takes about half a second on a long list), so the
           next one is usually there before it is reached; if not, two skeleton rows stand in its place at their height. -->
      <UiScrollFade v-else color="white" class="flex-1" :end-distance="1500" @end="listView?.loadMore()">
        <TicketsSidebarLoading v-if="listLoading" />

        <template v-else>
          <TicketsSidebarList ref="listView" :tickets="list" :query="query.trim()" />
          <TicketsSidebarLoading v-if="loadingMore" :rows="2" />
        </template>
      </UiScrollFade>

      <TicketsSidebarDownload />
    </div>
  </aside>
</template>
