import { effectScope, type EffectScope } from "vue";

const fetchByNumberInflight = new Map<string, Promise<void>>();
let detailScope: EffectScope | null = null;
// Each fetch of the whole list is numbered; only the latest one may write the list.
let listRequest = 0;
// A page was asked for while the whole list was on its way; it is fetched once the list lands.
let pageWanted = false;
// Closed tickets come this many at a time (TICKET_CLOSED_GROUP)
const CLOSED_PAGE = 50;
const emptyNewDraft = (): NewTicketDraft => ({ description: "", priority: "", assignedTo: "", files: [] });

export const useTickets = () => {
  const { users, me, userMap } = useWorkspace();
  const { prepareTicketAttachmentUploads, prepareTicketCommentAttachmentUploads, uploadPreparedTicketAttachments } = useFileStorage();
  const apiFetch = useRequestFetch();

  // ── State ─────────────────────────────────────────────────────────────────
  type FetchParams = {
    search?: string;
    number?: number;
    statuses?: string[] | null;
    priorities?: string[];
    creatorIds?: string[];
    assigneeIds?: string[];
    teamIds?: string[];
    unread?: boolean;
  };

  const list = useState<any[]>("tickets:list", () => []);
  // The list is the one for the current filters: a fetch for them has landed (reload clears it)
  const loaded = useState("tickets:loaded", () => false);
  const listInFlight = useState("tickets:listInFlight", () => 0);
  const loadingMore = useState("tickets:loadingMore", () => false);
  // The last fetch brought fewer closed tickets than it asked for: none are left to page in. Read from the fetch
  // itself rather than the group's total, which a deleted or reopened ticket leaves stale until the next refresh.
  const closedComplete = useState("tickets:closedComplete", () => true);
  // default: "all" tab without search → exclude closed
  const fetchParams = useState<FetchParams>("tickets:fetchParams", () => ({}));
  // Tickets opened in the unread view: read now, they stay in it until the person changes the view
  const keepIds = useState<string[]>("tickets:keepIds", () => []);
  const active = useState<any | null>("tickets:active", () => null);
  const cache = useState<Record<string, any>>("tickets:cache", () => ({}));
  const selectedId = useState<string | null>("tickets:selectedId", () => null);
  const drafts = useState<Record<string, { body: string; files: File[] }>>("tickets:commentDrafts", () => ({}));
  const newDraft = useState<NewTicketDraft>("tickets:newDraft", emptyNewDraft);
  const readCursor = useState<string | null>("tickets:readCursor", () => null);
  const detailLoadedAt = useState<number>("tickets:detail:loadedAt", () => 0);

  // ── Computed ──────────────────────────────────────────────────────────────
  // The list is empty and not known to be: no fetch for these filters has landed yet (the server renders this too,
  // before any fetch starts). A refresh of a list known to be empty (realtime, coming back to the tab) shows no skeleton.
  const listLoading = computed(() => !list.value.length && !loaded.value);

  const closedRows = computed(() => list.value.filter((t) => t.sort_group === TICKET_CLOSED_GROUP));
  const hasMoreClosed = computed(() => closedRows.value.length > 0 && !closedComplete.value);

  const ticket = computed(() => {
    if (selectedId.value == null) return null;
    const source = active.value ?? list.value.find((t) => String(t.id) === selectedId.value) ?? null;
    if (!source) return null;

    const allUsers = [...users.value, ...(me.value ? [me.value] : [])];
    const userMap = {
      ...Object.fromEntries(allUsers.filter((u) => u?.auth_user_id).map((u) => [u.auth_user_id, u])),
      ...(source.user_map || {}),
    };

    // The workspace's own row first: it is kept current and knows who has left; the list's copy stands in until it loads.
    return {
      ...source,
      created_by_user: userMap[source.created_by] ?? source.created_by_user ?? null,
      assigned_to_user: userMap[source.assigned_to] ?? source.assigned_to_user ?? null,
      user_map: userMap,
    };
  });

  // ── Helpers ───────────────────────────────────────────────────────────────
  const orgId = () => {
    if (!me.value?.org_id) throw new Error("Organization not found");
    return me.value.org_id;
  };

  const syncList = (id: string, data: any) => {
    const key = String(id);
    const i = list.value.findIndex((t) => String(t.id) === key);
    if (i > -1) list.value[i] = { ...list.value[i], ...data };
    if (cache.value[key]) cache.value[key] = { ...cache.value[key], ...data };
    // Active ticket aynı kayıtsa onu da güncelle (realtime UPDATE'in detail'a yansıması için)
    if (active.value && String(active.value.id) === key) {
      active.value = { ...active.value, ...data };
    }
  };

  type TicketsResponse = { tickets?: any[] };

  const _buildQuery = () => {
    const p = fetchParams.value;
    const q: Record<string, string> = {};
    if (p.search?.trim()) q.search = p.search.trim();
    if (p.number) q.number = String(p.number);
    if (p.statuses?.length) q.statuses = p.statuses.join(",");
    if (p.priorities?.length) q.priorities = p.priorities.join(",");
    if (p.creatorIds?.length) q.creator_ids = p.creatorIds.join(",");
    if (p.assigneeIds?.length) q.assignee_ids = p.assigneeIds.join(",");
    if (p.teamIds?.length) q.team_ids = p.teamIds.join(",");
    if (p.unread) q.unread = "1";
    if (keepIds.value.length) q.keep_ids = keepIds.value.join(",");
    return q;
  };

  // The whole list again, with as many closed tickets as are already scrolled in, so a refresh keeps its length. A later
  // fetch (a new filter, another refresh) wins over this one.
  const refreshList = async () => {
    if (import.meta.server) return;
    const request = ++listRequest;
    listInFlight.value++;
    try {
      const closedLimit = Math.max(CLOSED_PAGE, closedRows.value.length);
      const data = await apiFetch<TicketsResponse>("/api/tickets", { query: { ..._buildQuery(), closed_limit: String(closedLimit) } });
      if (request === listRequest && data?.tickets) {
        list.value = data.tickets;
        closedComplete.value = closedRows.value.length < closedLimit;
        loaded.value = true;
      }
    } finally {
      listInFlight.value--;
      if (!listInFlight.value && pageWanted) {
        pageWanted = false;
        loadMoreClosed().catch(() => {});
      }
    }
  };

  // The next page of closed tickets, after the last one in the list. Not while the whole list is being fetched: that
  // fetch may drop the last rows (new closed tickets push them out of its count), and a page after them would leave a
  // gap; the page waits for it instead. A fetch that starts meanwhile drops the page, which is asked for again unless
  // the filters changed (reload sets new ones), so a new list isn't paged unasked.
  const loadMoreClosed = async (): Promise<void> => {
    if (import.meta.server || loadingMore.value || !hasMoreClosed.value) return;
    if (listInFlight.value) {
      pageWanted = true;
      return;
    }
    const last = closedRows.value[closedRows.value.length - 1];
    const request = listRequest;
    const params = fetchParams.value;
    let dropped = false;
    loadingMore.value = true;
    try {
      const query = { ..._buildQuery(), statuses: "closed", closed_limit: String(CLOSED_PAGE), closed_after: last.updated_at, closed_after_id: String(last.id) };
      const data = await apiFetch<TicketsResponse>("/api/tickets", { query });
      dropped = request !== listRequest;
      if (!dropped && data?.tickets) {
        const known = new Set(list.value.map((t) => String(t.id)));
        list.value = [...list.value, ...data.tickets.filter((t) => !known.has(String(t.id)))];
        closedComplete.value = data.tickets.length < CLOSED_PAGE;
      }
    } finally {
      loadingMore.value = false;
    }
    if (dropped && fetchParams.value === params) await loadMoreClosed();
  };

  const reload = async (updates: Partial<FetchParams>) => {
    fetchParams.value = { ...fetchParams.value, ...updates };
    keepIds.value = [];
    list.value = [];
    loaded.value = false;
    pageWanted = false;
    await refreshList();
  };

  const removeFromList = (id: string) => {
    list.value = list.value.filter((t) => String(t.id) !== id);
    if (selectedId.value === id) selectedId.value = null;
    delete drafts.value[id];
  };

  const setActive = (data: any) => {
    detailLoadedAt.value = Date.now();
    active.value = data;
    cache.value[String(data.id)] = data;
    syncList(String(data.id), data);
  };

  const patchActive = (partial: Record<string, any>) => {
    if (!active.value?.id) return;
    const key = String(active.value.id);
    active.value = { ...active.value, ...partial };
    cache.value[key] = active.value;
    syncList(key, active.value);
  };

  // ── Selection ─────────────────────────────────────────────────────────────
  const select = (id: string | null) => {
    if (selectedId.value === id) return;
    selectedId.value = id;
    if (!id) {
      readCursor.value = null;
      return;
    }
    const i = list.value.findIndex((t) => String(t.id) === id);
    if (i > -1) {
      readCursor.value = list.value[i].my_viewed_at ?? null;
      list.value[i] = { ...list.value[i], my_viewed_at: new Date().toISOString(), is_unread: false };
      if (fetchParams.value.unread && !keepIds.value.includes(id)) keepIds.value.push(id);
    } else {
      readCursor.value = null;
    }
  };

  const selectByNumber = async (number: string) => {
    const found = list.value.find((t) => String(t.number) === number);
    if (found) {
      select(String(found.id));
      return;
    }
    if (import.meta.server) return;
    const existing = fetchByNumberInflight.get(number);
    if (existing) return existing;
    const task = (async () => {
      try {
        const data = (await apiFetch<{ ticket?: any }>(`/api/tickets/${number}`))?.ticket;
        if (data?.id) {
          setActive(data);
          select(String(data.id));
        }
      } finally {
        fetchByNumberInflight.delete(number);
      }
    })();
    fetchByNumberInflight.set(number, task);
    return task;
  };

  // ── List ──────────────────────────────────────────────────────────────────
  // The list's first fetch, once. It may run before the session is established; realtime fetches again once it is.
  const useList = () => {
    if (loaded.value || listInFlight.value) return;
    refreshList().catch(() => {});
  };

  // ── Detail ────────────────────────────────────────────────────────────────
  const detailPending = useState<boolean>("tickets:detail:pending", () => false);

  const useDetail = () => {
    if (!import.meta.client) return { pending: detailPending };
    if (detailScope) return { pending: detailPending };

    detailScope = effectScope(true);
    detailScope.run(() => {
      const load = async () => {
        if (selectedId.value == null) return;
        const id = selectedId.value;
        detailPending.value = true;
        try {
          const data = (await apiFetch<{ ticket?: any }>(`/api/tickets/${id}`))?.ticket;
          if (data?.id && selectedId.value === id) setActive(data);
        } finally {
          if (selectedId.value === id) detailPending.value = false;
        }
      };
      watch(
        selectedId,
        (id) => {
          if (id == null) {
            active.value = null;
            return;
          }
          const hit = cache.value[id];
          active.value = hit ?? null;
          void load();
        },
        { immediate: true },
      );
    });

    return { pending: detailPending };
  };

  // ── Mutations ─────────────────────────────────────────────────────────────
  // Caller'ın optimistic patchActive'i çağırması beklenir; bu sadece API wrapper.
  const update = async (body: Record<string, any>, idIn?: string | null) => {
    const id = idIn ?? (ticket.value?.id ? String(ticket.value.id) : null) ?? selectedId.value;
    if (id == null) return null;
    return await apiFetch<{ ok: true }>(`/api/tickets/${id}`, { method: "PATCH", body });
  };

  const create = async ({ description, priority, assignedTo }: NewTicketPayload): Promise<NewTicket> => {
    const res = await apiFetch<{ ok: true; id: string; title: string; number: number }>("/api/tickets", { method: "POST", body: { description, priority, assignedTo } });
    return { id: res.id, title: res.title, number: res.number };
  };

  // Sends the new ticket's draft and clears it at once, so the form is free while the ticket is made; if it can't be
  // made the draft comes back, unless something new was written meanwhile. Its files go up once the ticket exists, and
  // files that fail leave the ticket without them (filesFailed) rather than bring the draft back for a second ticket.
  const submitDraft = async (): Promise<NewTicket & { filesFailed: boolean }> => {
    const draft = newDraft.value;
    newDraft.value = emptyNewDraft();
    let created: NewTicket;
    try {
      created = await create({ description: draft.description.trim(), priority: draft.priority as TicketPriority, assignedTo: draft.assignedTo });
    } catch (error) {
      if (!newDraft.value.description) newDraft.value = draft;
      throw error;
    }
    const filesFailed = await uploadAttachments(created.id, draft.files).then(
      () => false,
      () => true,
    );
    return { ...created, filesFailed };
  };

  const remove = async (idIn?: string | null) => {
    const id = idIn ?? selectedId.value;
    if (id == null) return null;
    return await apiFetch<{ ok: true }>(`/api/tickets/${id}`, { method: "DELETE" });
  };

  const updateComment = async (ticketId: string, commentId: string, body: string) => {
    return await apiFetch<{ ok: true }>(`/api/tickets/${ticketId}/comment/${commentId}`, { method: "PATCH", body: { body } });
  };

  const deleteComment = async (ticketId: string, commentId: string) => {
    return await apiFetch<{ ok: true }>(`/api/tickets/${ticketId}/comment/${commentId}`, { method: "DELETE" });
  };

  // Active ticket'ı sunucudan yeniden çekip overwrite eder. Optimistic mutation hatasında revert için.
  const refreshActiveDetail = async () => {
    const id = selectedId.value;
    if (id == null || import.meta.server) return;
    try {
      const data = (await apiFetch<{ ticket?: any }>(`/api/tickets/${id}`))?.ticket;
      if (data?.id && selectedId.value === id) setActive(data);
    } catch {
      /* swallow */
    }
  };

  // The fields of a ticket that the timeline records: the event, the request's field and the error shown when it fails
  const FIELD_EVENTS = {
    status: { type: "status_changed", body: "status", error: "Durum güncellenemedi" },
    priority: { type: "priority_changed", body: "priority", error: "Öncelik güncellenemedi" },
    assigned_to: { type: "assignee_changed", body: "assignedTo", error: "Sorumlu güncellenemedi" },
  } as const;

  // The open ticket's `field` set to `value`, with the event the timeline shows for it until the server's arrives
  const fieldChange = (field: keyof typeof FIELD_EVENTS, value: string, at = new Date()) => {
    const current = active.value;
    const { type } = FIELD_EVENTS[field];
    const localId = crypto.randomUUID();
    return {
      [field]: value,
      events: [
        ...(current?.events || []),
        {
          id: `local-${localId}`,
          __key: `${type}-${localId}`,
          type,
          actor_id: me.value?.auth_user_id ?? null,
          created_at: at.toISOString(),
          data: { from: current?.[field], to: value },
        },
      ],
    };
  };

  // A field of the open ticket that the timeline records, changed at once with its event; if the server refuses, the
  // detail is fetched again.
  const changeActive = async (field: keyof typeof FIELD_EVENTS, value: string) => {
    const current = active.value;
    if (!current?.id || current[field] === value) return;

    const { body, error } = FIELD_EVENTS[field];
    patchActive(fieldChange(field, value));

    try {
      await update({ [body]: value }, current.id);
    } catch {
      push.error(error);
      await refreshActiveDetail();
    }
  };

  // Whose call closing a ticket is: its creator's, or once the creator has left the organization, its assignee's.
  const closerOf = (t: any): string | null => (userMap.value.get(t?.created_by)?.deactivated_at ? t?.assigned_to : t?.created_by) ?? null;

  // As on GitHub, an admin may also close any ticket they can see.
  const canClose = (t: any) => me.value?.auth_user_id === closerOf(t) || me.value?.role === "manager";

  // Gives (on) or takes back the person's reaction to the open ticket's description (commentId null) or a comment, at
  // once; if the server refuses, the detail is fetched again. A comment still being sent has no id to react to yet.
  const react = async (commentId: string | null, reaction: TicketReactionKey, on: boolean) => {
    const current = active.value;
    const myId = me.value?.auth_user_id;
    if (!current?.id || !myId || commentId?.startsWith("local-")) return;

    const reactions: TicketReaction[] = current.reactions ?? [];
    const isThis = (r: TicketReaction) => r.comment_id === commentId && r.user_id === myId && r.reaction === reaction;
    if (reactions.some(isThis) === on) return;

    patchActive({
      reactions: on ? [...reactions, { id: `local-${crypto.randomUUID()}`, comment_id: commentId, user_id: myId, reaction }] : reactions.filter((r) => !isThis(r)),
    });

    try {
      await apiFetch(`/api/tickets/${current.id}/reactions`, { method: "POST", body: { commentId, reaction, on } });
    } catch {
      push.error("Tepki kaydedilemedi");
      await refreshActiveDetail();
    }
  };

  // Attachment links last 24 hours (server/lib/storage.ts): renews them before a ticket left open outlives them.
  const refreshStaleDetail = () => {
    if (detailLoadedAt.value && Date.now() - detailLoadedAt.value > 12 * 60 * 60 * 1000) void refreshActiveDetail();
  };

  // ── Attachments ───────────────────────────────────────────────────────────
  const uploadAttachments = async (ticketId: string, files: File[]) => {
    if (!files.length) return [] as AttachmentUpload[];
    const prepared = prepareTicketAttachmentUploads(orgId(), ticketId, files);
    const uploaded = await uploadPreparedTicketAttachments(prepared);
    if (uploaded.length) await apiFetch(`/api/tickets/${ticketId}/attachments`, { method: "POST", body: { attachments: uploaded } });
    return uploaded;
  };

  const removeAttachmentFromTicket = async (ticketId: string, attachmentId: string) => {
    if (String(ticket.value?.id ?? "") === String(ticketId)) {
      const current = ticket.value?.attachments || [];
      const attachments = current.filter((a: any) => a.id !== attachmentId);
      patchActive({ attachments });
    }
    await apiFetch(`/api/tickets/${ticketId}/attachments/${attachmentId}`, { method: "DELETE" });
  };

  // ── Comments ──────────────────────────────────────────────────────────────
  // `status`: the step the comment is sent with ("Yorumla ve kapat"), shown at once like the comment itself
  const addComment = async ({ ticketId, body, files, actor, status }: { ticketId: string; body: string; files: File[]; actor?: any; status?: TicketStatus }) => {
    const message = body.trim();
    if (!message) return;

    const localId = `local-${crypto.randomUUID()}`;
    const stableKey = `comment-${localId}`;
    const actorId = actor?.auth_user_id ?? null;
    const localAttachments = files.map((f, i) => ({ id: `local-${localId}-${i}`, path: "", name: f.name, size: f.size, mime: f.type || undefined, url: URL.createObjectURL(f) }));
    const revokeLocalUrls = () => localAttachments.forEach((a) => a.url && URL.revokeObjectURL(a.url));
    const isActive = String(ticket.value?.id ?? "") === String(ticketId);
    const sentAt = new Date();

    if (isActive) {
      const userMap = { ...(ticket.value?.user_map || {}) };
      const commentAttachments = { ...(ticket.value?.comment_attachments || {}) };
      if (actor && actorId && !userMap[actorId]) userMap[actorId] = actor;
      if (localAttachments.length) commentAttachments[localId] = localAttachments;
      patchActive({
        user_map: userMap,
        comments: [
          ...(ticket.value?.comments || []),
          { id: localId, __key: stableKey, type: "comment", actor_id: actorId, created_at: sentAt.toISOString(), updated_at: null, data: { commentId: localId, message } },
        ],
        comment_attachments: commentAttachments,
        // Just before the comment, as the server records it
        ...(status && status !== ticket.value?.status ? fieldChange("status", status, new Date(sentAt.getTime() - 1)) : {}),
      });
    }

    // Not: AI status inference server'da background'da çalışıyor; status_changed event'i
    // realtime üzerinden gelecek (tickets/index.vue'deki ticket_events INSERT handler'ı reconcile yapacak).
    const res = await apiFetch<{ ok: boolean; commentId: string; statusFailed: boolean }>(`/api/tickets/${ticketId}/comment`, {
      method: "POST",
      body: { body: message, attachments: [], status },
    });

    // The comment went through without its status: the detail shows what the server kept
    if (res.statusFailed) {
      push.error(FIELD_EVENTS.status.error);
      if (isActive) void refreshActiveDetail();
    }

    if (isActive) {
      patchActive({
        comments: (ticket.value?.comments || []).map((c: any) =>
          c.id !== localId ? c : { ...c, id: res.commentId, __key: stableKey, data: { ...c.data, commentId: res.commentId } },
        ),
      });
      if (ticket.value?.comment_attachments?.[localId]) {
        const commentAttachments = { ...ticket.value.comment_attachments };
        commentAttachments[res.commentId] = commentAttachments[localId]!;
        delete commentAttachments[localId];
        patchActive({ comment_attachments: commentAttachments });
      }
    }

    if (!files.length) {
      revokeLocalUrls();
      return;
    }

    const setCommentAttachments = (attachments: any[]) => {
      if (String(ticket.value?.id ?? "") !== String(ticketId)) return;
      patchActive({ comment_attachments: { ...ticket.value?.comment_attachments, [res.commentId]: attachments } });
    };

    void (async () => {
      try {
        const uploaded = await uploadPreparedTicketAttachments(prepareTicketCommentAttachmentUploads(orgId(), ticketId, res.commentId, files));
        if (!uploaded.length) return;
        const attachmentRes = await apiFetch<{ ok: boolean; attachments: any[] }>(`/api/tickets/${ticketId}/comment/${res.commentId}/attachments`, {
          method: "POST",
          body: { attachments: uploaded },
        });
        setCommentAttachments((attachmentRes.attachments || []).map((a: any) => ({ ...a, uploader_id: actorId, created_at: new Date().toISOString() })));
      } catch {
        // The comment is already posted, so its files can't go back to the draft as a chat message's do.
        setCommentAttachments([]);
        push.error(`Dosyalar yüklenemedi: ${files.map((f) => f.name).join(", ")}`);
      } finally {
        revokeLocalUrls();
      }
    })();
  };

  const removeCommentAttachment = async (ticketId: string, commentId: string, attachment: any) => {
    if (String(ticket.value?.id ?? "") === String(ticketId) && ticket.value?.comment_attachments?.[commentId]) {
      const commentAttachments = { ...ticket.value.comment_attachments };
      commentAttachments[commentId] = commentAttachments[commentId]!.filter((a: any) => a.id !== attachment.id);
      if (!commentAttachments[commentId]?.length) delete commentAttachments[commentId];
      patchActive({ comment_attachments: commentAttachments });
    }
    await apiFetch(`/api/tickets/${ticketId}/comment/${commentId}/${attachment.id}`, { method: "DELETE" });
  };

  return {
    list,
    listLoading,
    selectedId,
    ticket,
    drafts,
    newDraft,
    readCursor,
    select,
    selectByNumber,
    patchActive,
    changeActive,
    canClose,
    closerOf,
    react,
    useList,
    useDetail,
    update,
    submitDraft,
    remove,
    updateComment,
    deleteComment,
    refreshActiveDetail,
    refreshStaleDetail,
    refreshList,
    loadMoreClosed,
    loadingMore,
    reload,
    syncList,
    removeFromList,
    removeAttachmentFromTicket,
    addComment,
    removeCommentAttachment,
  };
};
