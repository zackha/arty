// Desktop first, then browser, then phone: the order places are listed on a person card.
const PLATFORM_ORDER: PresencePlatform[] = ["macos", "windows", "web", "ios", "android"];

// "12 dk", "3 sa", "2 gün": how long ago someone last did something.
const awayFor = (activeAt: string) => {
  const minutes = Math.max(1, Math.floor((Date.now() - Date.parse(activeAt)) / 60_000));
  return minutes < 60 ? `${minutes} dk` : minutes < 1440 ? `${Math.floor(minutes / 60)} sa` : `${Math.floor(minutes / 1440)} gün`;
};

export const useWorkspaceUser = (userId: MaybeRefOrGetter<string>) => {
  const { users, teams, presence } = useWorkspace();
  const id = computed(() => toValue(userId));

  const user = computed(() => users.value.find((u) => u.auth_user_id === id.value));
  const name = computed(() => (user.value ? [user.value.first_name, user.value.last_name].filter(Boolean).join(" ").trim() || user.value.email || "İsimsiz kullanıcı" : ""));
  const status = computed(() => presence.value[id.value]?.status);
  // How long an idle person has been away.
  const idleFor = computed(() => {
    const since = presence.value[id.value];
    return since?.status === "idle" ? awayFor(since.activeAt) : "";
  });
  // Who they're on a call with, while status is "call".
  const callWith = computed(() => presence.value[id.value]?.callWith ?? "");
  const online = computed(() => Boolean(status.value));
  // Where they're signed in right now, each with its own status (and, when idle, for how long).
  const places = computed(() =>
    (presence.value[id.value]?.places ?? [])
      .map((place) => ({ ...place, idleFor: place.status === "idle" ? awayFor(place.activeAt) : "" }))
      .sort((a, b) => PLATFORM_ORDER.indexOf(a.platform) - PLATFORM_ORDER.indexOf(b.platform)),
  );
  const userTeams = computed(() => teams.value.filter((t) => !t.is_default && [...t.members, ...t.supervisors].some((m) => m.auth_user_id === id.value)).map((t) => t.name));

  return { user, name, status, idleFor, callWith, online, places, userTeams };
};
