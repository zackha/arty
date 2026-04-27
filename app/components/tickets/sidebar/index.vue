<script setup lang="ts">
const { me, teams } = useWorkspace();
const { list, useList } = useTickets();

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
  // Üye veya sorumlusu yönetimimdeki biri olan tüm takımları göster
  return teams.value.filter((t) => [...t.members, ...t.supervisors].some((m) => m.auth_user_id && ids.has(m.auth_user_id)));
});

const base = computed(() => {
  const search = query.value.trim().toLowerCase();
  const items = list.value.filter(
    (ticket) =>
      (!priority.value.length || priority.value.includes(ticket.priority as TicketPriority)) &&
      (!unreadOnly.value || ticket.is_unread) &&
      (!creatorIds.value.length || creatorIds.value.includes(ticket.created_by)) &&
      (!assigneeIds.value.length || assigneeIds.value.includes(ticket.assigned_to)) &&
      (!teamIds.value.length ||
        teamIds.value.some((id) => {
          const team = teams.value.find((t) => t.id === id);
          if (!team) return false;
          const memberIds = new Set([...team.members, ...team.supervisors].map((m) => m.auth_user_id).filter(Boolean));
          return memberIds.has(ticket.assigned_to);
        })),
  );

  if (!search) return items;

  return items.filter((ticket) => {
    const user = ticket?.created_by_user;
    return `${ticket?.title ?? ""} ${ticket?.description ?? ""} ${user?.first_name ?? ""} ${user?.last_name ?? ""} ${user?.email ?? ""}`.toLowerCase().includes(search);
  });
});

const priorities = computed(() => {
  const items = new Set(list.value.map((ticket) => ticket.priority as TicketPriority));
  return (Object.keys(PRIORITY_META) as TicketPriority[]).filter((item) => items.has(item));
});

const creators = computed(() => {
  const seen = new Set<string>();
  const result: { id: string; name: string; avatarPath?: string | null; isMe?: boolean }[] = [];
  for (const ticket of list.value) {
    const id = ticket.created_by;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const u = ticket.created_by_user;
    const name = u ? `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() : id;
    result.push({ id, name, avatarPath: u?.avatar_path ?? null, isMe: id === myId.value });
  }
  return result;
});

const assignees = computed(() => {
  const seen = new Set<string>();
  const result: { id: string; name: string; avatarPath?: string | null; isMe?: boolean }[] = [];
  for (const ticket of list.value) {
    const id = ticket.assigned_to;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const u = ticket.assigned_to_user;
    const name = u ? `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() : id;
    result.push({ id, name, avatarPath: u?.avatar_path ?? null, isMe: id === myId.value });
  }
  return result;
});

const filteredTickets = computed(() => {
  if (!tab.value) return base.value;
  if (tab.value === "all") return query.value.trim() ? base.value : base.value.filter((ticket) => ticket.status !== "closed");
  return base.value.filter((ticket) => ticket.status === tab.value);
});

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
  <aside class="flex flex-col overflow-hidden border-r border-black/15 max-lg:w-xs lg:w-[36%] xl:w-[32%] 2xl:w-[28%]">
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
      <TicketsSidebarLoading v-if="pending && !list.length" />

      <TicketsSidebarEmpty
        v-else-if="!filteredTickets.length"
        v-model:tab="tab"
        v-model:query="query"
        v-model:priority="priority"
        :status="activeStatus"
        :title="emptyTitle"
        :description="emptyDescription" />

      <TicketsSidebarList v-else :tickets="filteredTickets" />
    </div>
  </aside>
</template>
