export const useWorkspaceUser = (userId: MaybeRefOrGetter<string>) => {
  const { users, teams } = useWorkspace();
  const onlineUserIds = useState<string[]>("workspace:online-user-ids", () => []);
  const id = computed(() => toValue(userId));

  const user = computed(() => users.value.find((u) => u.auth_user_id === id.value));
  const name = computed(() =>
    user.value
      ? [user.value.first_name, user.value.last_name].filter(Boolean).join(" ").trim() || user.value.email || "İsimsiz kullanıcı"
      : "",
  );
  const online = computed(() => onlineUserIds.value.includes(id.value));
  const userTeams = computed(() =>
    teams.value.filter((t) => !t.is_default && [...t.members, ...t.supervisors].some((m) => m.auth_user_id === id.value)).map((t) => t.name),
  );

  return { user, name, online, userTeams };
};
