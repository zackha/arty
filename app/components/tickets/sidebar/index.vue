<script setup lang="ts">
import { useIntersectionObserver, useDebounceFn } from "@vueuse/core";

const { me, users, teams } = useWorkspace();
const { list, hasMore, loadingMore, searching, loadMore, reload, useList } = useTickets();

const sentinel = ref<HTMLElement | null>(null);
useIntersectionObserver(sentinel, ([entry]) => {
  if (entry?.isIntersecting && hasMore.value && !loadingMore.value) loadMore();
});

const { pending } = useList();

const tab = ref<TicketWorkspaceTab | null>("all");
const priority = ref<TicketPriority[]>([]);
const query = ref("");
const unreadOnly = ref(false);
const creatorIds = ref<string[]>([]);
const teamIds = ref<string[]>([]);
const assigneeIds = ref<string[]>([]);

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

// "all" tab: search aktifse kapalı dahil tümünü göster, değilse kapalıyı gizle
const computeStatuses = (t: TicketWorkspaceTab | null, q: string): string[] | null => {
  if (!t) return null;
  if (t === "all") return q.trim() ? null : ["open", "in_progress", "resolved"];
  return [t];
};

// Filtre değişince anında reload
watch([tab, priority, unreadOnly, creatorIds, teamIds, assigneeIds], () => {
  reload({
    statuses: computeStatuses(tab.value, query.value),
    priorities: priority.value.length ? priority.value : undefined,
    unreadOnly: unreadOnly.value || undefined,
    creatorIds: creatorIds.value.length ? creatorIds.value : undefined,
    assigneeIds: assigneeIds.value.length ? assigneeIds.value : undefined,
    teamIds: teamIds.value.length ? teamIds.value : undefined,
  });
});

// Arama 300ms debounce — statuses de query'e bağlı olduğundan birlikte gönderilir
watch(
  query,
  useDebounceFn((q: string) => reload({ search: q, statuses: computeStatuses(tab.value, q) }), 300),
);

// Tüm öncelikleri her zaman göster (filtre seçenekleri server-side filterdan bağımsız)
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

const activeStatus = computed(() => STATUS_META[tab.value ?? "all"]);
const hasFilters = computed(() => priority.value.length > 0 || unreadOnly.value || creatorIds.value.length > 0 || teamIds.value.length > 0 || assigneeIds.value.length > 0);

const emptyTitle = computed(() =>
  !list.value.length
    ? "Henüz talep yok"
    : query.value.trim() || hasFilters.value
      ? "Eşleşen talep bulunamadı"
      : tab.value === "all"
        ? "Aktif talep yok"
        : tab.value
          ? `${activeStatus.value.label} talep yok`
          : "Gösterilecek talep yok",
);

const emptyDescription = computed(() =>
  !list.value.length
    ? "İlk talep oluşturulduğunda burada listelenecek."
    : query.value.trim() || hasFilters.value
      ? "Arama veya filtreleri değiştirip tekrar deneyin."
      : tab.value === "all"
        ? "Açık veya devam eden talepler burada görünecek."
        : tab.value
          ? "Bu durumdaki talepler burada listelenecek."
          : "Bu görünümde listelenecek kayıt bulunmuyor.",
);
</script>

<template>
  <aside class="flex w-[clamp(20rem,28vw,28rem)] shrink-0 flex-col overflow-hidden border-r border-black/15">
    <div class="shrink-0 p-4">
      <TicketsSidebarHeader />

      <div class="space-y-3">
        <TicketsSidebarSearch v-model:query="query" />
        <TicketsSidebarTabs
          v-model:tab="tab"
          v-model:priority="priority"
          v-model:unreadOnly="unreadOnly"
          v-model:creatorIds="creatorIds"
          v-model:teamIds="teamIds"
          v-model:assigneeIds="assigneeIds"
          :priorities="priorities"
          :creators="creators"
          :assignees="assignees"
          :supervised-teams="supervisedTeams" />
      </div>
    </div>

    <div class="flex-1 overflow-y-auto">
      <TicketsSidebarLoading v-if="(pending && !list.length) || searching" />

      <TicketsSidebarEmpty
        v-else-if="!list.length"
        v-model:tab="tab"
        v-model:query="query"
        v-model:priority="priority"
        :status="activeStatus"
        :title="emptyTitle"
        :description="emptyDescription" />

      <TicketsSidebarList v-else :tickets="list" />

      <div v-if="loadingMore" class="flex justify-center py-3">
        <UIcon name="i-lucide-loader-circle" class="animate-spin text-gray-400" />
      </div>

      <div ref="sentinel" class="h-px" />
    </div>
  </aside>
</template>
