export const useWorkspaceUser = (userId: MaybeRefOrGetter<string>) => {
  const { users, teams, presence } = useWorkspace();
  const id = computed(() => toValue(userId));

  const user = computed(() => users.value.find((u) => u.auth_user_id === id.value));
  const name = computed(() => (user.value ? [user.value.first_name, user.value.last_name].filter(Boolean).join(" ").trim() || user.value.email || "İsimsiz kullanıcı" : ""));
  const status = computed(() => presence.value[id.value]?.status);
  // "12 dk", "3 sa", "2 gün": how long an idle person has been away.
  const idleFor = computed(() => {
    const since = presence.value[id.value];
    if (since?.status !== "idle") return "";
    const minutes = Math.max(1, Math.floor((Date.now() - Date.parse(since.activeAt)) / 60_000));
    return minutes < 60 ? `${minutes} dk` : minutes < 1440 ? `${Math.floor(minutes / 60)} sa` : `${Math.floor(minutes / 1440)} gün`;
  });
  // Who they're on a call with, while status is "call".
  const callWith = computed(() => presence.value[id.value]?.callWith ?? "");
  const online = computed(() => Boolean(status.value));
  const userTeams = computed(() => teams.value.filter((t) => !t.is_default && [...t.members, ...t.supervisors].some((m) => m.auth_user_id === id.value)).map((t) => t.name));

  return { user, name, status, idleFor, callWith, online, userTeams };
};
