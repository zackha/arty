import { effectScope, type EffectScope } from "vue";

const fetchByNumberInflight = new Map<string, Promise<void>>();
let detailScope: EffectScope | null = null;

export const useTickets = () => {
  const { users, me } = useWorkspace();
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
  };

  const list = useState<any[]>("tickets:list", () => []);
  const loaded = useState("tickets:loaded", () => false);
  const searching = useState("tickets:searching", () => false);
  // default: "all" tab without search → exclude closed
  const fetchParams = useState<FetchParams>("tickets:fetchParams", () => ({}));
  const active = useState<any | null>("tickets:active", () => null);
  const cache = useState<Record<string, any>>("tickets:cache", () => ({}));
  const selectedId = useState<string | null>("tickets:selectedId", () => null);
  const drafts = useState<Record<string, { body: string; files: File[] }>>("tickets:commentDrafts", () => ({}));
  const readCursor = useState<string | null>("tickets:readCursor", () => null);

  // ── Computed ──────────────────────────────────────────────────────────────
  const ticket = computed(() => {
    if (selectedId.value == null) return null;
    const source = active.value ?? list.value.find((t) => String(t.id) === selectedId.value) ?? null;
    if (!source) return null;

    const allUsers = [...users.value, ...(me.value ? [me.value] : [])];
    const userMap = {
      ...Object.fromEntries(allUsers.filter((u) => u?.auth_user_id).map((u) => [u.auth_user_id, u])),
      ...(source.user_map || {}),
    };

    return {
      ...source,
      created_by_user: source.created_by_user ?? userMap[source.created_by] ?? null,
      assigned_to_user: source.assigned_to_user ?? userMap[source.assigned_to] ?? null,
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
    return q;
  };

  const refreshList = async () => {
    if (import.meta.server) return;
    const data = await apiFetch<TicketsResponse>("/api/tickets", { query: _buildQuery() });
    if (data?.tickets) {
      list.value = data.tickets;
      loaded.value = true;
    }
  };

  const reload = async (updates: Partial<FetchParams>) => {
    fetchParams.value = { ...fetchParams.value, ...updates };
    list.value = [];
    searching.value = true;
    try {
      await refreshList();
    } finally {
      searching.value = false;
    }
  };

  const removeFromList = (id: string) => {
    list.value = list.value.filter((t) => String(t.id) !== id);
    if (selectedId.value === id) selectedId.value = null;
    delete drafts.value[id];
  };

  const setActive = (data: any) => {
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

  // ── File helpers ──────────────────────────────────────────────────────────
  const dropFile = (current: File[], index: number) => current.filter((_, i) => i !== index);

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
      list.value[i] = { ...list.value[i], my_viewed_at: new Date().toISOString() };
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
  const useList = () => {
    const pending = ref(false);
    const load = async () => {
      if (pending.value || loaded.value) return;
      pending.value = true;
      try {
        await refreshList();
      } catch {
        // ignore – may be called before session is established
      } finally {
        pending.value = false;
      }
    };
    void load();
    return { pending };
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
  const addComment = async ({ ticketId, body, files, actor }: { ticketId: string; body: string; files: File[]; actor?: any }) => {
    const message = body.trim();
    if (!message) return;

    const localId = `local-${crypto.randomUUID()}`;
    const stableKey = `comment-${localId}`;
    const actorId = actor?.auth_user_id ?? null;
    const localAttachments = files.map((f, i) => ({ id: `local-${localId}-${i}`, name: f.name, size: f.size, mime: f.type || undefined, url: URL.createObjectURL(f) }));
    const revokeLocalUrls = () => localAttachments.forEach((a) => a.url && URL.revokeObjectURL(a.url));
    const isActive = String(ticket.value?.id ?? "") === String(ticketId);

    if (isActive) {
      const userMap = { ...(ticket.value?.user_map || {}) };
      const commentAttachments = { ...(ticket.value?.comment_attachments || {}) };
      if (actor && actorId && !userMap[actorId]) userMap[actorId] = actor;
      if (localAttachments.length) commentAttachments[localId] = localAttachments;
      patchActive({
        user_map: userMap,
        comments: [
          ...(ticket.value?.comments || []),
          { id: localId, __key: stableKey, type: "comment", actor_id: actorId, created_at: new Date().toISOString(), updated_at: null, data: { commentId: localId, message } },
        ],
        comment_attachments: commentAttachments,
      });
    }

    // Not: AI status inference server'da background'da çalışıyor; status_changed event'i
    // realtime üzerinden gelecek (tickets/index.vue'deki ticket_events INSERT handler'ı reconcile yapacak).
    const res = await apiFetch<{ ok: boolean; commentId: string }>(`/api/tickets/${ticketId}/comment`, {
      method: "POST",
      body: { body: message, attachments: [] },
    });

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

    void (async () => {
      try {
        const uploaded = await uploadPreparedTicketAttachments(prepareTicketCommentAttachmentUploads(orgId(), ticketId, res.commentId, files));
        if (!uploaded.length) return;
        const attachmentRes = await apiFetch<{ ok: boolean; attachments: any[] }>(`/api/tickets/${ticketId}/comment/${res.commentId}/attachments`, {
          method: "POST",
          body: { attachments: uploaded },
        });
        if (localAttachments.length && String(ticket.value?.id ?? "") === String(ticketId)) {
          const commentAttachments = { ...(ticket.value?.comment_attachments || {}) };
          const keep = new Set((commentAttachments[res.commentId] || []).map((a: any) => `${a?.name}::${a?.size}`));
          commentAttachments[res.commentId] = (attachmentRes.attachments || []).filter((a: any) => keep.has(`${a?.name}::${a?.size}`));
          patchActive({ comment_attachments: commentAttachments });
        }
      } catch {
      } finally {
        revokeLocalUrls();
      }
    })();
  };

  const removeCommentAttachment = async (ticketId: string, commentId: string, attachment: any) => {
    if (attachment?.url) URL.revokeObjectURL(attachment.url);
    if (String(ticket.value?.id ?? "") === String(ticketId) && ticket.value?.comment_attachments?.[commentId]) {
      const commentAttachments = { ...ticket.value.comment_attachments };
      commentAttachments[commentId] = commentAttachments[commentId]!.filter((a: any) => a.id !== attachment.id);
      if (!commentAttachments[commentId]?.length) delete commentAttachments[commentId];
      patchActive({ comment_attachments: commentAttachments });
    }
    if (!attachment?.path || String(attachment?.id || "").startsWith("local-")) return;
    await apiFetch(`/api/tickets/${ticketId}/comment/${commentId}/${attachment.id}`, { method: "DELETE" });
  };

  return {
    list,
    searching,
    selectedId,
    ticket,
    drafts,
    readCursor,
    select,
    selectByNumber,
    patchActive,
    useList,
    useDetail,
    update,
    create,
    remove,
    updateComment,
    deleteComment,
    refreshActiveDetail,
    refreshList,
    reload,
    syncList,
    removeFromList,
    dropFile,
    uploadAttachments,
    removeAttachmentFromTicket,
    addComment,
    removeCommentAttachment,
  };
};
