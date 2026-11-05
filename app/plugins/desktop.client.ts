// What only the desktop app does: register itself as a device of whoever signs in, show ticket notifications broadcast
// by the server on the private notify:<user id> channel, say each weekday morning what the daily brief expects of
// them, and once on each device what the quick ticket shortcut does. Chat notifications are in chat-badge.
export default defineNuxtPlugin(() => {
  const appInfo = window.electron?.appInfo;
  const notifyTicket = window.electron?.notifyTicket;
  const { isQuickTicket, quickTicketShortcut } = useDesktopPlatform();
  if (!appInfo || !notifyTicket || isQuickTicket) return;

  const supabase = useSupabaseClient();
  const route = useRoute();
  const pane = useState("pane");
  const { me, userMap } = useWorkspace();
  const { addComment } = useTickets();
  const { getPublicUrl } = useFileStorage();
  const { expected, load, show } = useDailyBrief();

  window.electron?.onOpenTicket?.(({ number }) => {
    pane.value = "tickets";
    navigateTo(`/ticket/${number}`);
  });

  // The sheet lives on the tickets pane
  window.electron?.onOpenBrief?.(() => {
    pane.value = "tickets";
    if (route.path.startsWith("/messages") || route.path.startsWith("/notes")) navigateTo("/");
    show();
  });

  // Once a day on each device, on a weekday from 09:00, or when the app first runs after that if it was off, and only
  // if something is expected of the person. A failed load tries again at the next check; one check runs at a time, so
  // a slow load can't let a second one through.
  const notifyBrief = window.electron?.notifyBrief;
  let checking = false;
  const checkBrief = async () => {
    const uid = me.value?.auth_user_id;
    const now = new Date();
    if (checking || !uid || !notifyBrief || now.getDay() === 0 || now.getDay() === 6 || now.getHours() < 9) return;
    const key = `brief:notified:${uid}`;
    const today = localToday();
    checking = true;
    try {
      if (localStorage.getItem(key) === today || !(await load())) return;
      localStorage.setItem(key, today);
      if (expected.value.length) notifyBrief({ count: expected.value.length });
    } catch {
    } finally {
      checking = false;
    }
  };
  setInterval(() => void checkBrief(), 60_000);

  // Once on each device, to whoever signs in first; desktop apps older than the quick ticket window can't.
  const announceQuickTicket = window.electron?.announceQuickTicket;
  const announceQuickTicketOnce = () => {
    if (!announceQuickTicket || localStorage.getItem("quick-ticket:announced")) return;
    localStorage.setItem("quick-ticket:announced", "1");
    announceQuickTicket({ title: "Yeni: Hızlı talep", body: `${quickTicketShortcut} ile her uygulamadan talep açın.` });
  };

  // A reply typed into a ticket notification becomes a comment, as if written on the ticket.
  window.electron?.onReplyTicket?.(({ ticketId, body }) => void addComment({ ticketId, body, files: [], actor: me.value }));

  watch(
    () => me.value?.auth_user_id ?? "",
    (uid, _prev, onCleanup) => {
      if (!uid) return;

      void checkBrief();
      announceQuickTicketOnce();
      void appInfo().then((info) => info && $fetch("/api/me/devices", { method: "POST", body: info }).catch(() => {}));

      const channel = supabase
        .channel(`notify:${uid}`, { config: { private: true } })
        .on("broadcast", { event: "ticket" }, ({ payload }) => {
          const viewing = document.hasFocus() && pane.value === "tickets" && route.path === `/ticket/${payload.number}`;
          const actor = payload.actorId ? userMap.value.get(payload.actorId) : undefined;
          if (!viewing) notifyTicket({ ...payload, icon: getPublicUrl("user-avatars", actor?.avatar_path) });
        })
        .subscribe();

      onCleanup(() => void supabase.removeChannel(channel));
    },
    { immediate: true },
  );
});
