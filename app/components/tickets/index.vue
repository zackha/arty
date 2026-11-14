<script setup lang="ts">
useAppTitle("Talepler");

const route = useRoute();
const { ticket, selectedId, useDetail, selectByNumber, refreshList, syncList, removeFromList, refreshActiveDetail, refreshStaleDetail } = useTickets();
const { me } = useWorkspace();
const supabase = useSupabaseClient();

const detail = useDetail();

watch(
  () => route.params.number as string | undefined,
  (number) => {
    if (number) void selectByNumber(number);
  },
  { immediate: true },
);

const orgId = computed(() => me.value?.org_id ?? "");
const meId = computed(() => me.value?.auth_user_id ?? "");

let reconcileTimer: ReturnType<typeof setTimeout> | null = null;

const scheduleReconcile = (delay = 250) => {
  if (reconcileTimer) clearTimeout(reconcileTimer);
  reconcileTimer = setTimeout(() => {
    reconcileTimer = null;
    void refreshList().catch(() => {});
    refreshStaleDetail();
  }, delay);
};

watch(
  [orgId, meId],
  ([org], _prev, onCleanup) => {
    if (!org) return;

    // Changes that come in bursts (a comment's files, reactions) share one refresh of the open ticket.
    let detailTimer: ReturnType<typeof setTimeout> | null = null;
    const refreshDetailSoon = () => {
      if (detailTimer) clearTimeout(detailTimer);
      detailTimer = setTimeout(() => void refreshActiveDetail(), 250);
    };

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
        if (!id) return;
        removeFromList(id);
        // Group totals come from the server: the refresh brings them back in step
        scheduleReconcile();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "ticket_events", filter: `org_id=eq.${org}` }, ({ new: ev }) => {
        scheduleReconcile();
        // Active ticket'ta dış aktör veya AI bir event ekledi → detail'ı yenile (events array'i için).
        // Self-fire'ı atla: kendi optimistic state zaten doğru, gereksiz re-fetch flicker yaratabilir.
        const myUid = me.value?.auth_user_id;
        if (selectedId.value && String((ev as any).ticket_id) === selectedId.value && ((ev as any).actor_id !== myUid || (ev as any).payload?.ai)) {
          void refreshActiveDetail();
        }
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "ticket_comments", filter: `org_id=eq.${org}` }, ({ new: c }) => {
        scheduleReconcile();
        const myUid = me.value?.auth_user_id;
        if (selectedId.value && String((c as any).ticket_id) === selectedId.value && (c as any).author_id !== myUid) {
          void refreshActiveDetail();
        }
      })
      // A comment's files arrive after the comment, inserted together by one upload.
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "ticket_comment_attachments", filter: `org_id=eq.${org}` }, ({ new: a }) => {
        if (selectedId.value && String(a.ticket_id) === selectedId.value && a.uploader_id !== me.value?.auth_user_id) refreshDetailSoon();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "ticket_reactions", filter: `org_id=eq.${org}` }, ({ new: r }) => {
        if (selectedId.value && String(r.ticket_id) === selectedId.value && r.user_id !== me.value?.auth_user_id) refreshDetailSoon();
      })
      // A taken-back reaction comes with its id alone; one the open ticket shows was taken back by someone else (the
      // person's own is gone from it already).
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "ticket_reactions", filter: `org_id=eq.${org}` }, ({ old: r }) => {
        if (ticket.value?.reactions?.some((x: TicketReaction) => x.id === r.id)) refreshDetailSoon();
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
      window.addEventListener("focus", refreshStaleDetail);
    }

    onCleanup(() => {
      if (reconcileTimer) clearTimeout(reconcileTimer);
      if (detailTimer) clearTimeout(detailTimer);
      if (import.meta.client) {
        window.removeEventListener("online", reconcileWhenVisible);
        window.removeEventListener("pageshow", reconcileWhenVisible);
        document.removeEventListener("visibilitychange", reconcileWhenVisible);
        window.removeEventListener("focus", refreshStaleDetail);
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
      <BriefLauncher />
    </div>
  </Transition>
</template>
