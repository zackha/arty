let channel: any = null;
let topic = "";

export const useWorkspacePresence = () => {
  const supabase = useSupabaseClient();
  const { me } = useWorkspace();
  const onlineUserIds = useState<string[]>("workspace:online-user-ids", () => []);

  const sync = () => {
    const ids = new Set<string>();
    for (const presences of Object.values((channel?.presenceState() as Record<string, Array<{ userId?: string }>>) ?? {})) {
      for (const presence of presences) if (presence.userId) ids.add(presence.userId);
    }
    onlineUserIds.value = [...ids];
  };

  const close = async () => {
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
    if (!nextTopic || !userId) return void (await close());
    if (topic === nextTopic && channel) return;
    await close();
    topic = nextTopic;
    const current = (channel = supabase.channel(nextTopic) as any);
    current.on("presence", { event: "sync" }, sync).subscribe(async (status: string) => {
      if (status === "SUBSCRIBED" && channel === current) await current.track({ userId });
    });
  };

  watch([() => me.value?.org_id, () => me.value?.auth_user_id], () => void start(), { immediate: true });

  onScopeDispose(() => {
    if (import.meta.server) return;
    window.removeEventListener("pageshow", start);
    window.removeEventListener("pagehide", close);
    void close();
  });

  if (import.meta.client) {
    window.addEventListener("pageshow", start);
    window.addEventListener("pagehide", close);
  }

  return { onlineUserIds };
};
