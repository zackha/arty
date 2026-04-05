<script setup lang="ts">
const { me } = useWorkspace();
const { tickets, useTicketsList } = useTickets();

const ticketsList = useTicketsList();

const tab = ref<TicketWorkspaceTab | null>("all");
const priority = ref<TicketPriority | "">("");
const query = ref("");
const mineOnly = ref(false);

const base = computed(() => {
  const search = query.value.trim().toLowerCase();
  const items = tickets.value.filter((ticket) => (!priority.value || ticket.priority === priority.value) && (!mineOnly.value || ticket.created_by === me.value?.auth_user_id));

  if (!search) return items;

  return items.filter((ticket) => {
    const user = ticket?.created_by_user;
    return `${ticket?.title ?? ""} ${ticket?.description ?? ""} ${user?.first_name ?? ""} ${user?.last_name ?? ""} ${user?.email ?? ""}`.toLowerCase().includes(search);
  });
});

const priorities = computed(() => {
  const items = new Set(tickets.value.map((ticket) => ticket.priority as TicketPriority));
  return (Object.keys(PRIORITY_META) as TicketPriority[]).filter((item) => items.has(item));
});

const filteredTickets = computed(() => {
  if (!tab.value) return base.value;
  if (tab.value === "all") return query.value.trim() ? base.value : base.value.filter((ticket) => ticket.status !== "closed");
  return base.value.filter((ticket) => ticket.status === tab.value);
});

const activeStatus = computed(() => STATUS_META[tab.value ?? "all"]);
const hasFilters = computed(() => Boolean(priority.value) || mineOnly.value);

const emptyTitle = computed(() =>
  !tickets.value.length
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
  !tickets.value.length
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
  <aside class="flex flex-col overflow-hidden border-r border-black/15 max-lg:w-xs lg:w-[34%] xl:w-[30%] 2xl:w-[26%]">
    <div class="shrink-0 p-4">
      <TicketsSidebarHeader v-model:priority="priority" v-model:mineOnly="mineOnly" :has-tickets="Boolean(tickets.length)" :priorities="priorities" />

      <div v-if="tickets.length" class="space-y-3">
        <TicketsSidebarSearch v-model:query="query" />
        <TicketsSidebarTabs v-model:tab="tab" />
      </div>
    </div>

    <div class="flex-1 overflow-y-auto">
      <TicketsSidebarLoading v-if="ticketsList.pending.value && !tickets.length" />

      <TicketsSidebarEmpty
        v-else-if="!filteredTickets.length"
        v-model:tab="tab"
        v-model:query="query"
        v-model:priority="priority"
        v-model:mineOnly="mineOnly"
        :status="activeStatus"
        :title="emptyTitle"
        :description="emptyDescription" />

      <TicketsSidebarList v-else :tickets="filteredTickets" />
    </div>
  </aside>
</template>
