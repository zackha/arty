export const useWorkspacePresence = () => {
  const supabase = useSupabaseClient();
  const apiFetch = useRequestFetch();
  const { me } = useWorkspace();
  const onlineUserIds = useState<string[]>("workspace:online-user-ids", () => []);
  let channel: any = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;

  const ping = async () => {
    await apiFetch("/api/me/presence", { method: "POST" });
  };

  const syncPresence = () => {
    onlineUserIds.value = Object.keys((channel?.presenceState() as Record<string, unknown>) ?? {});
  };

  const stop = async () => {
    onlineUserIds.value = [];
    if (pingTimer) {
      clearInterval(pingTimer);
      pingTimer = null;
    }
    if (!channel) return;
    await supabase.removeChannel(channel);
    channel = null;
  };

  const start = async (orgId: string, userId: string) => {
    await stop();
    channel = supabase
      .channel(`workspace:presence:${orgId}`, {
        config: { presence: { key: userId } },
      })
      .on("presence", { event: "sync" }, syncPresence)
      .on("presence", { event: "join" }, syncPresence)
      .on("presence", { event: "leave" }, syncPresence)
      .subscribe(async (status: string) => {
        if (status !== "SUBSCRIBED" || !channel) return;
        await ping();
        pingTimer = setInterval(() => void ping(), 60_000);
        await channel.track({});
        syncPresence();
      });
  };

  watch(
    [() => me.value?.org_id, () => me.value?.auth_user_id],
    async ([orgId, userId]) => {
      if (import.meta.server) return;
      if (!orgId || !userId) {
        await stop();
        return;
      }

      await start(orgId, userId);
    },
    { immediate: true },
  );

  onScopeDispose(() => {
    if (import.meta.server) return;
    void stop();
  });

  return { onlineUserIds };
};
