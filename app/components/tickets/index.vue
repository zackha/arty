<script setup lang="ts">
useAppTitle("Talepler");

const route = useRoute();
const { ticket, useDetail, selectByNumber, refreshList, syncList, removeFromList } = useTickets();
const { me } = useWorkspace();
const supabase = useSupabaseClient();

const detail = useDetail();

watchEffect(() => {
  const number = route.params.number as string | undefined;
  if (number) void selectByNumber(number);
});

const orgId = computed(() => me.value?.org_id ?? "");
const meId = computed(() => me.value?.auth_user_id ?? "");

let reconcileTimer: ReturnType<typeof setTimeout> | null = null;

const scheduleReconcile = (delay = 250) => {
  if (reconcileTimer) clearTimeout(reconcileTimer);
  reconcileTimer = setTimeout(() => {
    reconcileTimer = null;
    void refreshList().catch(() => {});
  }, delay);
};

watch(
  [orgId, meId],
  ([org], _prev, onCleanup) => {
    if (!org) return;

    const ch = supabase
      .channel(`tickets:${org}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "tickets", filter: `org_id=eq.${org}` }, () => {
        scheduleReconcile(0);
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "tickets", filter: `org_id=eq.${org}` }, ({ new: t }) => {
        const id = String(t.id ?? "");
        if (!id) return;
        syncList(id, {
          title: t.title,
          status: t.status,
          priority: t.priority,
          assigned_to: t.assigned_to ?? null,
          updated_at: t.updated_at,
        });
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "tickets", filter: `org_id=eq.${org}` }, ({ old: t }) => {
        const id = String(t.id ?? "");
        if (id) removeFromList(id);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "ticket_events", filter: `org_id=eq.${org}` }, () => {
        scheduleReconcile();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "ticket_comments", filter: `org_id=eq.${org}` }, () => {
        scheduleReconcile();
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") scheduleReconcile(0);
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") scheduleReconcile(1000);
      });

    const reconcileWhenVisible = () => {
      if (document.visibilityState === "visible") scheduleReconcile();
    };

    if (import.meta.client) {
      window.addEventListener("online", reconcileWhenVisible);
      window.addEventListener("pageshow", reconcileWhenVisible);
      document.addEventListener("visibilitychange", reconcileWhenVisible);
    }

    onCleanup(() => {
      if (reconcileTimer) clearTimeout(reconcileTimer);
      if (import.meta.client) {
        window.removeEventListener("online", reconcileWhenVisible);
        window.removeEventListener("pageshow", reconcileWhenVisible);
        document.removeEventListener("visibilitychange", reconcileWhenVisible);
      }
      void supabase.removeChannel(ch);
    });
  },
  { immediate: true },
);
</script>

<template>
  <Transition name="page" mode="out-in">
    <div class="flex h-full w-full">
      <TicketsSidebar />
      <TicketsDetails :pending="detail.pending.value" :ticket="ticket" />
    </div>
  </Transition>
</template>
