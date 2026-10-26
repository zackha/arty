// What only the desktop app does: register itself as a device of whoever signs in, and show ticket
// notifications broadcast by the server on the private notify:<user id> channel. Chat notifications are in chat-badge.
export default defineNuxtPlugin(() => {
  const appInfo = window.electron?.appInfo;
  const notifyTicket = window.electron?.notifyTicket;
  if (!appInfo || !notifyTicket) return;

  const supabase = useSupabaseClient();
  const route = useRoute();
  const pane = useState("pane");
  const { me, userMap } = useWorkspace();
  const { addComment } = useTickets();
  const { getPublicUrl } = useFileStorage();

  window.electron?.onOpenTicket?.(({ number }) => {
    pane.value = "tickets";
    navigateTo(`/ticket/${number}`);
  });

  // A reply typed into a ticket notification becomes a comment, as if written on the ticket.
  window.electron?.onReplyTicket?.(({ ticketId, body }) => void addComment({ ticketId, body, files: [], actor: me.value }));

  watch(
    () => me.value?.auth_user_id ?? "",
    (uid, _prev, onCleanup) => {
      if (!uid) return;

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
