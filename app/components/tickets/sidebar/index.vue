<script setup lang="ts">
const { me, users, teams } = useWorkspace();
const { list, searching, reload, useList } = useTickets();

const { pending } = useList();

const statuses = ref<TicketStatus[]>([]);
const priority = ref<TicketPriority[]>([]);
const query = ref("");
const creatorIds = ref<string[]>([]);
const teamIds = ref<string[]>([]);
const assigneeIds = ref<string[]>([]);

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
  };
};

// Filtre değişince reload. Initial fetch zaten useList() tarafından yapılıyor;
// immediate: true ikinci paralel fetch'e neden oluyordu.
watch([statuses, priority, creatorIds, teamIds, assigneeIds], () => reload(buildParams()));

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
  const out: { id: string; name: string; avatarPath: string | null; isMe: boolean }[] = [];
  for (const u of [...users.value, ...(me.value ? [me.value] : [])]) {
    if (!u.auth_user_id || seen.has(u.auth_user_id)) continue;
    seen.add(u.auth_user_id);
    out.push({
      id: u.auth_user_id,
      name: `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() || u.auth_user_id,
      avatarPath: u.avatar_path ?? null,
      isMe: u.auth_user_id === myId.value,
    });
  }
  return out;
});

const isFiltered = computed(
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
        <TicketsSidebarSearch v-model:query="query" />
        <TicketsSidebarTabs
          v-model:statuses="statuses"
          v-model:priority="priority"
          v-model:creatorIds="creatorIds"
          v-model:teamIds="teamIds"
          v-model:assigneeIds="assigneeIds"
          :users="allUsers"
          :supervised-teams="supervisedTeams" />
      </div>
    </div>

    <div class="flex-1 overflow-y-auto">
      <TicketsSidebarLoading v-if="(pending && !list.length) || searching" />

      <TicketsSidebarEmpty v-else-if="!list.length" :is-filtered="isFiltered" :on-clear="clearAll" />

      <TicketsSidebarList v-else :tickets="list" :query="query.trim()" />
    </div>

    <TicketsSidebarDownload />
  </aside>
</template>
