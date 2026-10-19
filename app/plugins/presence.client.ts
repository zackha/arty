// Who is online, via Supabase Realtime Presence keyed by user id.
// Active while Arty is on screen; idle once it has been off screen for a while.
const IDLE_AFTER_MS = 5 * 60_000;
// Someone who drops out is kept for a moment, so a reload or a brief reconnect doesn't flash them offline.
const OFFLINE_GRACE_MS = 10_000;

export default defineNuxtPlugin(() => {
  const supabase = useSupabaseClient();
  const { me, users, presence } = useWorkspace();

  const status = ref<PresenceStatus>("active");
  let idleTimer: ReturnType<typeof setTimeout> | undefined;

  const updateStatus = () => {
    clearTimeout(idleTimer);
    if (document.visibilityState === "visible") status.value = "active";
    else idleTimer = setTimeout(() => (status.value = "idle"), IDLE_AFTER_MS);
  };

  const touchLastSeen = () => me.value && navigator.sendBeacon("/api/me/last-seen");

  watch(
    () => [me.value?.org_id, me.value?.auth_user_id] as const,
    ([orgId, userId], _, onCleanup) => {
      if (!orgId || !userId) return;

      const channel = supabase.channel(`workspace:presence:${orgId}`, { config: { presence: { key: userId } } });
      const track = () => channel.track({ userId, status: status.value });
      const leaving = new Map<string, ReturnType<typeof setTimeout>>();

      const goOffline = (id: string, leftAt: string) => {
        leaving.delete(id);
        const { [id]: _, ...rest } = presence.value;
        presence.value = rest;
        users.value = users.value.map((u) => (u.auth_user_id === id ? { ...u, last_seen_at: leftAt } : u));
      };

      channel
        .on("presence", { event: "sync" }, () => {
          // Read ids from the payload, not the key, so clients on older builds are counted too.
          // Any active tab wins; older builds send no status and count as active.
          const next: Record<string, PresenceStatus> = {};
          for (const meta of Object.values(channel.presenceState<{ userId: string; status?: PresenceStatus }>()).flat()) {
            if (next[meta.userId] !== "active") next[meta.userId] = meta.status ?? "active";
          }

          for (const id of Object.keys(presence.value)) {
            if (next[id]) {
              clearTimeout(leaving.get(id));
              leaving.delete(id);
            } else if (!leaving.has(id)) {
              leaving.set(id, setTimeout(goOffline, OFFLINE_GRACE_MS, id, new Date().toISOString()));
            }
          }
          for (const id of leaving.keys()) next[id] = presence.value[id]!;
          presence.value = next;
        })
        // Runs again after every automatic rejoin, so tracking survives reconnects.
        .subscribe((state) => {
          if (state !== "SUBSCRIBED") return;
          void track();
          touchLastSeen();
        });

      const stopStatusWatch = watch(status, () => void track());
      const heartbeat = setInterval(touchLastSeen, 60_000);

      onCleanup(() => {
        stopStatusWatch();
        clearInterval(heartbeat);
        leaving.forEach(clearTimeout);
        presence.value = {};
        void supabase.removeChannel(channel);
      });
    },
    { immediate: true },
  );

  updateStatus();
  document.addEventListener("visibilitychange", updateStatus);
  window.addEventListener("pagehide", touchLastSeen);
});
