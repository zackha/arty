let channel: any = null;
let topic = "";
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let lastSeenTouchedAt = 0;
let lastSeenInFlight = false;
let isSubscribed = false;

const HEARTBEAT_MS = 60_000;
const TOUCH_COOLDOWN_MS = 15_000;

export const useWorkspacePresence = () => {
  const supabase = useSupabaseClient();
  const { me, users } = useWorkspace();
  const onlineUserIds = useState<string[]>("workspace:online-user-ids", () => []);

  const updateOwnLastSeen = (lastSeenAt: string) => {
    const userId = me.value?.auth_user_id;
    if (!userId) return;
    if (me.value) me.value = { ...me.value, last_seen_at: lastSeenAt };
    users.value = users.value.map((u) => (u.auth_user_id === userId ? { ...u, last_seen_at: lastSeenAt } : u));
  };

  const touchLastSeen = async ({ force = false, keepalive = false } = {}) => {
    if (!import.meta.client || !me.value?.auth_user_id) return;
    const now = Date.now();
    if (!force && (lastSeenInFlight || now - lastSeenTouchedAt < TOUCH_COOLDOWN_MS)) return;

    lastSeenInFlight = true;
    lastSeenTouchedAt = now;
    try {
      const res = await fetch("/api/me/last-seen", { method: "POST", credentials: "same-origin", keepalive }).catch(() => null);
      if (res?.ok) updateOwnLastSeen(new Date(now).toISOString());
    } finally {
      lastSeenInFlight = false;
    }
  };

  const flushLastSeen = () => {
    if (!import.meta.client || !me.value?.auth_user_id) return;
    lastSeenTouchedAt = Date.now();
    updateOwnLastSeen(new Date(lastSeenTouchedAt).toISOString());
    if (!navigator.sendBeacon?.("/api/me/last-seen")) void touchLastSeen({ force: true, keepalive: true });
  };

  const startHeartbeat = () => {
    if (!import.meta.client || heartbeatTimer) return;
    heartbeatTimer = setInterval(() => {
      if (document.visibilityState === "visible") void touchLastSeen();
    }, HEARTBEAT_MS);
  };

  const stopHeartbeat = () => {
    if (!heartbeatTimer) return;
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  };

  const clearReconnectTimer = () => {
    if (!reconnectTimer) return;
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  };

  // clearOnlineIds=false during restart so the UI never flashes to empty
  const stop = async ({ clearOnlineIds = true } = {}) => {
    isSubscribed = false;
    clearReconnectTimer();
    stopHeartbeat();

    if (!channel) {
      topic = "";
      return;
    }

    topic = "";
    if (clearOnlineIds) onlineUserIds.value = [];

    const current = channel;
    channel = null;
    await current.untrack().catch(() => {});
    await supabase.removeChannel(current);
  };

  const scheduleRestart = () => {
    if (reconnectTimer) return;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      void restart();
    }, 1_000);
  };

  const start = async () => {
    const orgId = me.value?.org_id;
    const userId = me.value?.auth_user_id;
    const nextTopic = orgId ? `workspace:presence:${orgId}` : "";

    if (!nextTopic || !userId) return stop();
    if (channel && topic === nextTopic) {
      startHeartbeat();
      void touchLastSeen();
      return;
    }

    // Org changed — full stop including clearing the online list
    await stop();

    topic = nextTopic;
    channel = supabase.channel(nextTopic);

    // Capture channel ref so sync handler is tied to this specific subscription,
    // not the module-level `channel` that may get replaced during a restart.
    const current = channel;

    const handleSync = () => {
      const ids = new Set<string>();
      for (const list of Object.values(current.presenceState() as Record<string, Array<{ userId?: string }>>)) {
        for (const item of list) {
          if (item.userId) ids.add(item.userId);
        }
      }

      const now = new Date().toISOString();
      users.value = users.value.map((u) => (onlineUserIds.value.includes(u.auth_user_id) && !ids.has(u.auth_user_id) ? { ...u, last_seen_at: now } : u));
      onlineUserIds.value = [...ids];
    };

    current
      .on("presence", { event: "sync" }, handleSync)
      .on("presence", { event: "join" }, handleSync)
      .on("presence", { event: "leave" }, handleSync)
      .subscribe(async (status: string) => {
        if (channel !== current) return;
        if (status === "SUBSCRIBED") {
          isSubscribed = true;
          await current.track({ userId });
          void touchLastSeen({ force: true });
          startHeartbeat();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          isSubscribed = false;
          scheduleRestart();
        }
      });
  };

  const restart = async () => {
    await stop({ clearOnlineIds: false });
    await start();
  };

  const onVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      // Channel still alive — just resume heartbeat and refresh last_seen
      // Channel dead (timed out while hidden) — reconnect
      if (isSubscribed) {
        startHeartbeat();
        void touchLastSeen({ force: true });
      } else {
        void restart();
      }
    } else {
      // Tab hidden: keep the channel alive to avoid flash on return,
      // but stop the heartbeat to save resources
      flushLastSeen();
      stopHeartbeat();
    }
  };

  watch(
    () => [me.value?.org_id, me.value?.auth_user_id],
    () => void start(),
    { immediate: true },
  );

  const onPageHide = () => {
    flushLastSeen();
    void stop();
  };

  // restart() is async; addEventListener doesn't await, so wrap to swallow rejections
  const onPageShowOrOnline = () => void restart();

  if (import.meta.client) {
    window.addEventListener("pageshow", onPageShowOrOnline);
    window.addEventListener("online", onPageShowOrOnline);
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisibilityChange);
  }

  onScopeDispose(() => {
    if (import.meta.server) return;
    window.removeEventListener("pageshow", onPageShowOrOnline);
    window.removeEventListener("online", onPageShowOrOnline);
    window.removeEventListener("pagehide", onPageHide);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    void stop();
  });

  return { onlineUserIds };
};
