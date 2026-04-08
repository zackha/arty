let channel: any = null;
let topic = "";

export const useWorkspacePresence = () => {
  const supabase = useSupabaseClient();
  const { me, users } = useWorkspace();
  const onlineUserIds = useState<string[]>("workspace:online-user-ids", () => []);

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

    if (!channel) return;

    const current = channel;
    channel = null;

    await current.untrack().catch(() => {});
    await supabase.removeChannel(current);
  };

  const start = async () => {
    const orgId = me.value?.org_id;
    const userId = me.value?.auth_user_id;
    const nextTopic = orgId ? `workspace:presence:${orgId}` : "";

    if (!nextTopic || !userId) return await stop();
    if (channel && topic === nextTopic) return;

    await stop();

    topic = nextTopic;
    channel = supabase.channel(nextTopic);

    channel.on("presence", { event: "sync" }, sync).subscribe(async (status: string) => {
      if (status === "SUBSCRIBED" && channel) {
        await channel.track({ userId });
      }
    });
  };

  const hide = () => {
    navigator.sendBeacon?.("/api/me/last-seen");
    void stop();
  };

  watch(
    () => [me.value?.org_id, me.value?.auth_user_id],
    () => void start(),
    { immediate: true },
  );

  if (import.meta.client) {
    window.addEventListener("pageshow", start);
    window.addEventListener("pagehide", hide);
  }

  onScopeDispose(() => {
    if (import.meta.server) return;

    window.removeEventListener("pageshow", start);
    window.removeEventListener("pagehide", hide);
    void stop();
  });

  return { onlineUserIds };
};
