let channel: any = null;
let topic = "";
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let lastSeenTouchedAt = 0;
let lastSeenInFlight = false;

const LAST_SEEN_HEARTBEAT_MS = 60_000;
const LAST_SEEN_TOUCH_COOLDOWN_MS = 15_000;

export const useWorkspacePresence = () => {
  const supabase = useSupabaseClient();
  const { me, users } = useWorkspace();
  const onlineUserIds = useState<string[]>("workspace:online-user-ids", () => []);

  const updateOwnLastSeen = (lastSeenAt: string) => {
    const userId = me.value?.auth_user_id;
    if (!userId) return;

    if (me.value) me.value = { ...me.value, last_seen_at: lastSeenAt };
    users.value = users.value.map((user) => (user.auth_user_id === userId ? { ...user, last_seen_at: lastSeenAt } : user));
  };

  const touchLastSeen = async ({ force = false, keepalive = false }: { force?: boolean; keepalive?: boolean } = {}) => {
    if (!import.meta.client || !me.value?.auth_user_id) return;

    const now = Date.now();
    if (!force && (lastSeenInFlight || now - lastSeenTouchedAt < LAST_SEEN_TOUCH_COOLDOWN_MS)) return;

    lastSeenInFlight = true;
    lastSeenTouchedAt = now;
    const lastSeenAt = new Date(now).toISOString();

    try {
      const response = await fetch("/api/me/last-seen", { method: "POST", credentials: "same-origin", keepalive }).catch(() => null);

      if (response?.ok) updateOwnLastSeen(lastSeenAt);
    } finally {
      lastSeenInFlight = false;
    }
  };

  const startHeartbeat = () => {
    if (!import.meta.client || heartbeatTimer) return;
    heartbeatTimer = setInterval(() => {
      if (document.visibilityState === "visible") void touchLastSeen();
    }, LAST_SEEN_HEARTBEAT_MS);
  };

  const stopHeartbeat = () => {
    if (!heartbeatTimer) return;
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  };

  const clearReconnect = () => {
    if (!reconnectTimer) return;
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  };

  const flushLastSeen = () => {
    if (!import.meta.client || !me.value?.auth_user_id) return;

    lastSeenTouchedAt = Date.now();
    updateOwnLastSeen(new Date(lastSeenTouchedAt).toISOString());

    const queued = navigator.sendBeacon?.("/api/me/last-seen");
    if (!queued) void touchLastSeen({ force: true, keepalive: true });
  };

  const sync = () => {
    const ids = new Set<string>();

    for (const list of Object.values(channel?.presenceState?.() ?? {})) {
      for (const item of list as Array<{ userId?: string }>) {
        if (item.userId) ids.add(item.userId);
      }
    }

    const next = [...ids];
    const now = new Date().toISOString();

    users.value = users.value.map((user) => (onlineUserIds.value.includes(user.auth_user_id) && !ids.has(user.auth_user_id) ? { ...user, last_seen_at: now } : user));

    onlineUserIds.value = next;
  };

  const stop = async () => {
    topic = "";
    onlineUserIds.value = [];
    clearReconnect();
    stopHeartbeat();

    if (!channel) return;

    const current = channel;
    channel = null;

    await current.untrack().catch(() => {});
    await supabase.removeChannel(current);
  };

  const restart = async () => {
    await stop();
    await start();
  };

  const scheduleRestart = () => {
    if (reconnectTimer) return;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      void restart();
    }, 1000);
  };

  const start = async () => {
    const orgId = me.value?.org_id;
    const userId = me.value?.auth_user_id;
    const nextTopic = orgId ? `workspace:presence:${orgId}` : "";

    if (!nextTopic || !userId) return await stop();
    if (channel && topic === nextTopic) {
      startHeartbeat();
      void touchLastSeen();
      return;
    }

    await stop();

    topic = nextTopic;
    channel = supabase.channel(nextTopic);
    const current = channel;

    channel
      .on("presence", { event: "sync" }, sync)
      .on("presence", { event: "join" }, sync)
      .on("presence", { event: "leave" }, sync)
      .subscribe(async (status: string) => {
      if (channel !== current) return;
      if (status === "SUBSCRIBED") {
        await current.track({ userId });
        void touchLastSeen({ force: true });
        startHeartbeat();
      }
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") scheduleRestart();
    });
  };

  const hide = () => {
    flushLastSeen();
    void stop();
  };

  const visibility = () => {
    if (document.visibilityState === "visible") void restart();
    else flushLastSeen();
  };

  watch(
    () => [me.value?.org_id, me.value?.auth_user_id],
    () => void start(),
    { immediate: true },
  );

  if (import.meta.client) {
    window.addEventListener("pageshow", restart);
    window.addEventListener("online", restart);
    window.addEventListener("pagehide", hide);
    document.addEventListener("visibilitychange", visibility);
  }

  onScopeDispose(() => {
    if (import.meta.server) return;

    window.removeEventListener("pageshow", restart);
    window.removeEventListener("online", restart);
    window.removeEventListener("pagehide", hide);
    document.removeEventListener("visibilitychange", visibility);
    void stop();
  });

  return { onlineUserIds };
};
