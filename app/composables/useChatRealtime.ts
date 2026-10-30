// Single Supabase realtime channel for chat. Owns subscriptions and shared state
// (typing indicators, scroll-to-bottom request). Both the messages page and the
// always-on chat-badge plugin consume it; page only adds DOM-side concerns.

type Notifier = (msg: ChatMessage & { thread_id: string }, thread: ChatThread) => void;

let started = false;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let channel: any = null;
let lastReadKey = "";
let readTimer: ReturnType<typeof setTimeout> | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
let reconcileTimer: ReturnType<typeof setTimeout> | null = null;
let notifier: Notifier | null = null;
const localDeletes = new Set<string>();

export const setChatNotifier = (fn: Notifier | null) => {
  notifier = fn;
};

export const useChatRealtime = () => {
  // Per-user typing presence: { [threadId]: { [userId]: true } }
  const typingByThread = useState<Record<string, Record<string, true>>>("chat:typing", () => ({}));
  // Bumped whenever the active thread should scroll to bottom (realtime-driven)
  const scrollRequest = useState("chat:scrollRequest", () => 0);

  const sendTyping = (threadId: string, userId: string, value: boolean) => {
    if (!channel || !threadId || !userId) return;
    void channel.send({ type: "broadcast", event: "typing", payload: { threadId, userId, value } });
  };

  const markRead = (threadId: string, viewerUid: string) => {
    const { isPending, messagesOf, activeId } = useMessages();
    if (!threadId || isPending(threadId)) return;
    const last = messagesOf(threadId).at(-1);
    if (!last || last.author_id === viewerUid) return;
    const key = `${threadId}:${last.id}`;
    if (lastReadKey === key) return;
    if (readTimer) clearTimeout(readTimer);
    readTimer = setTimeout(async () => {
      readTimer = null;
      const curr = messagesOf(threadId).at(-1);
      if (activeId.value !== threadId || !curr || curr.author_id === viewerUid || `${threadId}:${curr.id}` !== key) return;
      lastReadKey = key;
      await $fetch(`/api/chat/threads/${threadId}/read`, { method: "POST" }).catch(() => {
        if (lastReadKey === key) lastReadKey = "";
      });
    }, 400);
  };

  // Suppress the realtime DELETE echo for a message we just deleted ourselves
  const suppressIncomingDelete = (msgId: string) => {
    localDeletes.add(msgId);
    setTimeout(() => localDeletes.delete(msgId), 5000);
  };

  return { typingByThread, scrollRequest, sendTyping, markRead, suppressIncomingDelete };
};

export const startChatRealtime = () => {
  if (started) return;
  started = true;

  const supabase = useSupabaseClient();
  const pane = useState("pane");
  const { me } = useWorkspace();
  const messages = useMessages();
  const { typingByThread, scrollRequest, markRead } = useChatRealtime();

  watch(
    [() => me.value?.org_id ?? "", messages.meId],
    async ([org, uid], _prev, onCleanup) => {
      if (!org || !uid) return;

      await messages.loadThreads();

      // Only a focused page is being looked at (not a hidden one, nor one behind another app); focusing it again reconciles and marks read.
      const isViewing = (tid: string) => pane.value === "messages" && messages.activeId.value === tid && document.hasFocus();

      const reconcileChat = async () => {
        await messages.loadThreads(true);
        const id = messages.activeId.value;
        if (!id || messages.isPending(id) || messages.pendingOptimisticIds.value.size) return;
        await messages.loadMessages(id);
        if (messages.activeId.value !== id) return;
        messages.syncPreview(id, { unread_count: 0 });
        scrollRequest.value++;
        markRead(id, uid);
      };

      const scheduleReconcile = (delay = 250) => {
        if (reconcileTimer) clearTimeout(reconcileTimer);
        reconcileTimer = setTimeout(() => {
          reconcileTimer = null;
          void reconcileChat().catch(() => {});
        }, delay);
      };

      const scheduleRefresh = () => {
        if (refreshTimer) return;
        refreshTimer = setTimeout(() => {
          refreshTimer = null;
          void messages.loadThreads(true);
        }, 250);
      };

      // Per-(thread,user) typing timers
      const typingTimers = new Map<string, ReturnType<typeof setTimeout>>();
      const expireTyping = (threadId: string, userId: string) => {
        const next = { ...typingByThread.value };
        const users = next[threadId];
        if (users && users[userId]) {
          const updated = { ...users };
          delete updated[userId];
          if (Object.keys(updated).length) next[threadId] = updated;
          else delete next[threadId];
          typingByThread.value = next;
        }
        const tk = `${threadId}:${userId}`;
        const existing = typingTimers.get(tk);
        if (existing) clearTimeout(existing);
        typingTimers.delete(tk);
      };

      const ch = supabase
        .channel(`chat:${org}`)
        .on("broadcast", { event: "typing" }, ({ payload }) => {
          if (!payload?.threadId || !payload.userId || payload.userId === uid) return;
          const tk = `${payload.threadId}:${payload.userId}`;
          const existing = typingTimers.get(tk);
          if (existing) clearTimeout(existing);
          if (!payload.value) {
            expireTyping(payload.threadId, payload.userId);
            return;
          }
          const next = { ...typingByThread.value };
          next[payload.threadId] = { ...(next[payload.threadId] ?? {}), [payload.userId]: true };
          typingByThread.value = next;
          typingTimers.set(
            tk,
            setTimeout(() => expireTyping(payload.threadId, payload.userId), 1200),
          );
        })
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_threads", filter: `org_id=eq.${org}` }, ({ old }) => {
          const id = String(old.id ?? "");
          if (id && messages.hasThread(id)) messages.removeThread(id);
        })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_threads", filter: `org_id=eq.${org}` }, ({ new: t }) => {
          const id = String(t.id ?? "");
          if (!id || !messages.hasThread(id)) return;
          const title = `${t.title ?? ""}`.trim();
          messages.patchThread(id, {
            title: title || null,
            icon_path: typeof t.icon_path === "string" ? t.icon_path || null : null,
            created_by: t.created_by,
            ...(title ? { display_title: title } : {}),
          });
        })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_messages", filter: `org_id=eq.${org}` }, ({ new: m }) => {
          const threadId = String(m.thread_id ?? "");
          const msgId = String(m.id ?? "");
          if (!threadId || !msgId || !messages.messageMap.value[threadId]) return;
          const patch: Partial<ChatMessage> = { read_by: m.read_by ?? [] };
          if (m.body !== undefined) patch.body = m.body;
          if (m.edited_at !== undefined) patch.edited_at = m.edited_at ?? undefined;
          messages.patchMessage(threadId, msgId, patch);
          if (m.body !== undefined) messages.syncPreview(threadId);
        })
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_participants", filter: `org_id=eq.${org}` }, ({ new: p }) => {
          const threadId = String(p.thread_id ?? "");
          if (threadId && (String(p.user_id ?? "") !== uid || messages.hasThread(threadId))) scheduleRefresh();
        })
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_participants", filter: `org_id=eq.${org}` }, ({ old: p }) => {
          const threadId = String(p.thread_id ?? "");
          if (threadId && (String(p.user_id ?? "") === uid || messages.hasThread(threadId))) scheduleRefresh();
        })
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `org_id=eq.${org}` }, async ({ new: m }) => {
          const next = m as (ChatMessage & { thread_id?: string }) | null;
          if (!next?.id || !next.thread_id) return;
          if (next.author_id !== uid && typingByThread.value[next.thread_id]?.[next.author_id]) {
            expireTyping(next.thread_id, next.author_id);
          }

          const exists = messages.messageMap.value[next.thread_id]?.some((x) => x.id === next.id);
          const isActive = isViewing(next.thread_id) && !exists;
          const known = messages.hasThread(next.thread_id);
          if (messages.messageMap.value[next.thread_id] && !exists) messages.pushMessage(next.thread_id, { ...next, attachments: [] });
          if (isActive) {
            if (next.author_id !== uid) markRead(next.thread_id, uid);
            messages.syncPreview(next.thread_id, { unread_count: 0 });
            scrollRequest.value++;
          }
          if (known) {
            const unread = next.author_id === uid ? 0 : (messages.threads.value.find((t) => t.id === next.thread_id)?.unread_count ?? 0) + 1;
            if (messages.messageMap.value[next.thread_id]) messages.syncPreview(next.thread_id, { unread_count: isActive ? 0 : unread });
            else messages.patchThread(next.thread_id, { last_message_body: next.body?.trim() ?? "", last_message_at: next.created_at, unread_count: isActive ? 0 : unread });
          } else {
            scheduleRefresh();
          }

          // Notification (electron) — only when sender is someone else and we're not viewing
          if (next.author_id !== uid && !isViewing(next.thread_id) && notifier) {
            let thread = messages.threads.value.find((t) => t.id === next.thread_id);
            if (!thread) {
              await messages.loadThreads(true);
              thread = messages.threads.value.find((t) => t.id === next.thread_id);
            }
            if (thread) notifier(next as ChatMessage & { thread_id: string }, thread);
          }
        })
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_message_attachments", filter: `org_id=eq.${org}` }, async ({ new: a }) => {
          const threadId = String(a.thread_id ?? "");
          if (!threadId || String(a.uploader_id ?? "") === uid) return;
          if (messages.messageMap.value[threadId] || messages.activeId.value === threadId) {
            await messages.loadMessages(threadId);
            messages.syncPreview(threadId, messages.activeId.value === threadId ? { unread_count: 0 } : {});
            if (messages.activeId.value === threadId) scrollRequest.value++;
          } else if (messages.hasThread(threadId)) {
            // Thread known but not loaded — chat_messages INSERT couldn't tell this was attachment-only.
            const t = messages.threads.value.find((x) => x.id === threadId);
            if (t && !t.last_message_body) messages.patchThread(threadId, { last_message_body: "Ekli mesaj" });
          }
        })
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_messages", filter: `org_id=eq.${org}` }, ({ old: m }) => {
          const msgId = String(m.id ?? "");
          if (msgId && localDeletes.delete(msgId)) return;
          // thread_id is only in the OLD payload when the table has REPLICA IDENTITY FULL.
          // Fall back to scanning messageMap so the active chat updates regardless of replica identity.
          let threadId = String(m.thread_id ?? "");
          if (!threadId && msgId) {
            for (const [tid, msgs] of Object.entries(messages.messageMap.value)) {
              if (msgs.some((x) => x.id === msgId)) {
                threadId = tid;
                break;
              }
            }
          }
          if (msgId && threadId) messages.dropMessage(threadId, msgId);
          if (threadId) messages.syncPreview(threadId, threadId === messages.activeId.value ? { unread_count: 0 } : {});
          scheduleRefresh();
        })
        .subscribe((status) => {
          if (status === "SUBSCRIBED") scheduleReconcile(0);
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") scheduleReconcile(1000);
        });

      channel = ch;

      const reconcileWhenVisible = () => {
        if (typeof document !== "undefined" && document.visibilityState === "visible") scheduleReconcile();
      };
      if (import.meta.client) {
        window.addEventListener("online", reconcileWhenVisible);
        window.addEventListener("pageshow", reconcileWhenVisible);
        document.addEventListener("visibilitychange", reconcileWhenVisible);
        window.addEventListener("focus", reconcileWhenVisible);
      }

      onCleanup(() => {
        if (readTimer) clearTimeout(readTimer);
        if (refreshTimer) clearTimeout(refreshTimer);
        if (reconcileTimer) clearTimeout(reconcileTimer);
        readTimer = null;
        refreshTimer = null;
        reconcileTimer = null;
        typingByThread.value = {};
        for (const t of typingTimers.values()) clearTimeout(t);
        typingTimers.clear();
        if (import.meta.client) {
          window.removeEventListener("online", reconcileWhenVisible);
          window.removeEventListener("pageshow", reconcileWhenVisible);
          document.removeEventListener("visibilitychange", reconcileWhenVisible);
          window.removeEventListener("focus", reconcileWhenVisible);
        }
        channel = null;
        void supabase.removeChannel(ch);
      });
    },
    { immediate: true },
  );
};
