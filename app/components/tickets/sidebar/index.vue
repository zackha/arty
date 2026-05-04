<script setup lang="ts">
const { me, users, teams } = useWorkspace();
const { list, hasMore, loadingMore, searching, loadMore, reload, useList } = useTickets();

const sentinel = ref<HTMLElement | null>(null);
useIntersectionObserver(sentinel, ([entry]) => {
  if (entry?.isIntersecting && hasMore.value && !loadingMore.value) loadMore();
});

const { pending } = useList();

const statuses = ref<TicketStatus[]>([]);
const priority = ref<TicketPriority[]>([]);
const query = ref("");
const creatorIds = ref<string[]>([]);
const teamIds = ref<string[]>([]);
const assigneeIds = ref<string[]>([]);
const activeGroups = ref<number[] | null>(null);

const myId = computed(() => me.value?.auth_user_id ?? me.value?.id ?? null);

const supervisedMemberIds = computed(() => {
  if (!myId.value) return new Set<string>();
  const ids = new Set<string>();
  for (const team of teams.value) {
    if (team.supervisors.some((s) => s.auth_user_id === myId.value)) {
      for (const m of [...team.members, ...team.supervisors]) {
        if (m.auth_user_id) ids.add(m.auth_user_id);
      }
    }
  }
  return ids;
});

const supervisedTeams = computed(() => {
  const ids = supervisedMemberIds.value;
  if (!ids.size) return [];
  return teams.value.filter((t) => [...t.members, ...t.supervisors].some((m) => m.auth_user_id && ids.has(m.auth_user_id)));
});

const resolveStatuses = (s: TicketStatus[], q: string): string[] | null => {
  if (s.length > 0) return s;
  return q.trim() ? null : ["open", "in_progress", "resolved"];
};

const buildParams = (q = query.value) => ({
  search: q,
  statuses: resolveStatuses(statuses.value, q),
  priorities: priority.value.length ? priority.value : undefined,
  creatorIds: creatorIds.value.length ? creatorIds.value : undefined,
  assigneeIds: assigneeIds.value.length ? assigneeIds.value : undefined,
  teamIds: teamIds.value.length ? teamIds.value : undefined,
  sortGroups: activeGroups.value?.length ? activeGroups.value : undefined,
});

// Filtre değişince anında reload — search de dahil, stale query kalmasın
watch([statuses, priority, creatorIds, teamIds, assigneeIds, activeGroups], () => reload(buildParams()), { immediate: true });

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

const priorities = computed(() => Object.keys(PRIORITY_META) as TicketPriority[]);

const allUsers = computed(() => {
  const seen = new Set<string>();
  return [...users.value, ...(me.value ? [me.value] : [])]
    .filter((u) => u.auth_user_id && !seen.has(u.auth_user_id) && seen.add(u.auth_user_id))
    .map((u) => ({
      id: u.auth_user_id,
      name: `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() || u.auth_user_id,
      avatarPath: u.avatar_path ?? null,
      isMe: u.auth_user_id === myId.value,
    }));
});

const creators = computed(() => allUsers.value);
const assignees = computed(() => allUsers.value);


const isFiltered = computed(
  () =>
    Boolean(query.value.trim()) ||
    statuses.value.length > 0 ||
    priority.value.length > 0 ||
    creatorIds.value.length > 0 ||
    teamIds.value.length > 0 ||
    assigneeIds.value.length > 0 ||
    !!activeGroups.value?.length,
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
  activeGroups.value = null;
  query.value = "";
  nextTick(() => {
    clearing = false;
  });
};
</script>

<template>
  <aside class="flex w-[clamp(20rem,27vw,27rem)] shrink-0 flex-col overflow-hidden border-r border-black/15">
    <div class="shrink-0 p-4">
      <TicketsSidebarHeader />

      <div class="space-y-3">
        <TicketsSidebarSearch v-model:query="query" />
        <TicketsSidebarTabs
          v-model:statuses="statuses"
          v-model:priority="priority"
          v-model:creatorIds="creatorIds"
          v-model:teamIds="teamIds"
          v-model:assigneeIds="assigneeIds"
          v-model:active-groups="activeGroups"
          :priorities="priorities"
          :creators="creators"
          :assignees="assignees"
          :supervised-teams="supervisedTeams" />
      </div>
    </div>

    <div class="flex-1 overflow-y-auto">
      <TicketsSidebarLoading v-if="(pending && !list.length) || searching" />

      <TicketsSidebarEmpty v-else-if="!list.length" :is-filtered="isFiltered" :on-clear="clearAll" />

      <TicketsSidebarList v-else :tickets="list" />

      <div v-if="loadingMore" class="flex flex-col">
        <div v-for="i in 3" :key="i" class="px-4 py-5 pe-4.5">
          <TicketsSidebarCreatingSkeleton />
        </div>
      </div>

      <div ref="sentinel" />
    </div>
  </aside>
</template>
