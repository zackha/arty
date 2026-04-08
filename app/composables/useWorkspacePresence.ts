let channel: any = null;
let activeTopic = "";

export const useWorkspacePresence = () => {
  const supabase = useSupabaseClient();
  const { me } = useWorkspace();
  const onlineUserIds = useState<string[]>("workspace:online-user-ids", () => []);

  const sync = () => {
    const ids = new Set<string>();
    for (const presences of Object.values((channel?.presenceState() as Record<string, Array<{ userId?: string }>>) ?? {})) {
      for (const presence of presences) {
        if (presence.userId) ids.add(presence.userId);
      }
    }
    onlineUserIds.value = [...ids];
  };

  const stop = async () => {
    activeTopic = "";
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
    if (!orgId || !userId) return void (await stop());
    const topic = `workspace:presence:${orgId}`;
    if (activeTopic === topic && channel) return;
    await stop();
    activeTopic = topic;
    const current = (channel = supabase.channel(topic) as any);
    current
      .on("presence", { event: "sync" }, sync)
      .subscribe(async (status: string) => {
        if (status !== "SUBSCRIBED" || channel !== current) return;
        await current.track({ userId });
      });
  };

  const hide = () => {
    onlineUserIds.value = [];
    activeTopic = "";
    if (!channel) return;
    const current = channel;
    channel = null;
    void current.untrack().catch(() => {});
    void supabase.removeChannel(current);
  };

  watch([() => me.value?.org_id, () => me.value?.auth_user_id], () => void start(), { immediate: true });

  onScopeDispose(() => {
    if (import.meta.server) return;
    window.removeEventListener("pageshow", start);
    window.removeEventListener("pagehide", hide);
    void stop();
  });

  if (import.meta.client) {
    window.addEventListener("pageshow", start);
    window.addEventListener("pagehide", hide);
  }

  return { onlineUserIds };
};
