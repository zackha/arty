export const useTickets = () => {
  const { users, me } = useWorkspace();
  const { prepareTicketAttachmentUploads, prepareTicketCommentAttachmentUploads, uploadPreparedTicketAttachments } = useFileStorage();
  const apiFetch = useRequestFetch();

  // ── State ─────────────────────────────────────────────────────────────────
  type FetchParams = {
    search?: string;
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
  const selectedId = useState<string | number | null>("tickets:selectedId", () => null);

  // ── Computed ──────────────────────────────────────────────────────────────
  const ticket = computed(() => {
    if (selectedId.value == null) return null;
    const source = active.value ?? list.value.find((t) => String(t.id) === String(selectedId.value)) ?? null;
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
  };

  type TicketsResponse = { tickets?: any[] };

  const _buildQuery = () => {
    const p = fetchParams.value;
    const q: Record<string, string> = {};
    if (p.search?.trim()) q.search = p.search.trim();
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
    list.value = list.value.filter((t) => String(t.id) !== String(id));
    if (String(selectedId.value) === String(id)) selectedId.value = null;
  };

  const setActive = (data: any) => {
    active.value = data;
    cache.value[String(data.id)] = data;
    syncList(data.id, data);
  };

  const patchActive = (partial: Record<string, any>) => {
    if (!active.value?.id) return;
    active.value = { ...active.value, ...partial };
    cache.value[String(active.value.id)] = active.value;
    syncList(active.value.id, active.value);
  };

  // ── File helpers ──────────────────────────────────────────────────────────
  const mergeFiles = (current: File[], incoming: Iterable<File>) => {
    const next = [...current];
    const seen = new Set(next.map((f) => `${f.name}-${f.size}-${f.lastModified}`));
    for (const f of incoming) {
      const key = `${f.name}-${f.size}-${f.lastModified}`;
      if (!seen.has(key)) {
        seen.add(key);
        next.push(f);
      }
    }
    return next;
  };

  const dropFile = (current: File[], index: number) => current.filter((_, i) => i !== index);

  // ── Selection ─────────────────────────────────────────────────────────────
  const select = (id: string | number | null) => {
    selectedId.value = id;
  };

  let _lastFetchedByNumber: string | null = null;
  const selectByNumber = async (number: string) => {
    const found = list.value.find((t) => String(t.number) === number);
    if (found) {
      select(found.id);
      _lastFetchedByNumber = null;
      return;
    }
    if (_lastFetchedByNumber === number) return;
    _lastFetchedByNumber = number;
    try {
      if (import.meta.server) return;
      const data = (await apiFetch<{ ticket?: any }>(`/api/tickets/${number}`))?.ticket;
      if (data?.id) {
        setActive(data);
        select(data.id);
      }
    } catch {
      _lastFetchedByNumber = null;
    }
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
  const useDetail = () => {
    const pending = ref(false);
    const load = async () => {
      if (selectedId.value == null) return;
      const id = String(selectedId.value);
      pending.value = true;
      try {
        if (import.meta.server) return;
        const data = (await apiFetch<{ ticket?: any }>(`/api/tickets/${id}`))?.ticket;
        if (data?.id && String(selectedId.value) === id) setActive(data);
      } finally {
        if (String(selectedId.value) === id) pending.value = false;
      }
    };
    watch(
      selectedId,
      (id) => {
        if (id == null) {
          active.value = null;
          return;
        }
        const hit = cache.value[String(id)];
        active.value = hit ?? null;
        void load();
      },
      { immediate: true },
    );
    return { pending };
  };

  // ── Mutations ─────────────────────────────────────────────────────────────
  const update = async (body: Record<string, any>, id: string | number | null = ticket.value?.id ?? selectedId.value) => {
    if (id == null) return null;
    const res = await apiFetch<{ ticket?: any }>(`/api/tickets/${id}`, { method: "PATCH", body });
    if (res?.ticket?.id) setActive(res.ticket);
    else if (String(ticket.value?.id ?? "") === String(id)) patchActive(body);
    else syncList(String(id), body);
    return res;
  };

  const create = async ({ description, priority, assignedTo }: NewTicketPayload): Promise<NewTicket> => {
    const res = await apiFetch<{ ok: true; id: string; title: string; number: number }>("/api/tickets", { method: "POST", body: { description, priority, assignedTo } });
    return { id: res.id, title: res.title, number: res.number };
  };

  // ── Attachments ───────────────────────────────────────────────────────────
  const uploadAttachments = async (ticketId: string, files: File[]) => {
    if (!files.length) return [] as TicketAttachmentUpload[];
    const prepared = prepareTicketAttachmentUploads(orgId(), ticketId, files);
    const uploaded = await uploadPreparedTicketAttachments(prepared);
    if (uploaded.length) await apiFetch(`/api/tickets/${ticketId}/attachments`, { method: "POST", body: { attachments: uploaded } });
    return uploaded;
  };

  const uploadDetailAttachments = async (ticketId: string, files: File[], actor?: any) => {
    if (!files.length) return [] as any[];
    const prepared = prepareTicketAttachmentUploads(orgId(), ticketId, files);
    const isActive = String(ticket.value?.id ?? "") === String(ticketId);
    if (isActive) {
      const current = ticket.value?.attachments || [];
      patchActive({
        attachments: [
          ...current,
          ...prepared.map(({ file, ...a }) => ({
            id: `local-${crypto.randomUUID()}`,
            path: a.path,
            name: a.name,
            size: a.size,
            mime: a.mime ?? null,
            url: file.type.startsWith("image/") ? URL.createObjectURL(file) : "",
            created_at: new Date().toISOString(),
            uploader_id: actor?.auth_user_id ?? actor?.id ?? null,
          })),
        ],
      });
    }
    await uploadPreparedTicketAttachments(prepared);
    const res = await apiFetch<{ ok: boolean; attachments: any[] }>(`/api/tickets/${ticketId}/attachments`, {
      method: "POST",
      body: { attachments: prepared.map(({ file: _f, ...a }) => a) },
    });
    if (isActive) {
      const byPath = new Map((res.attachments || []).map((a: any) => [a.path, a]));
      patchActive({ attachments: (ticket.value?.attachments || []).map((a: any) => byPath.get(a.path) ?? a) });
    }
    return res.attachments || [];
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
    const actorId = actor?.auth_user_id ?? actor?.id ?? ticket.value?.created_by_user?.auth_user_id ?? null;
    const localAttachments = files.map((f, i) => ({ id: `local-${localId}-${i}`, name: f.name, size: f.size, mime: f.type || undefined, url: URL.createObjectURL(f) }));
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

    const res = await apiFetch<{ ok: boolean; commentId: string; aiStatus?: string | null }>(`/api/tickets/${ticketId}/comment`, {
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
      if (res.aiStatus && ticket.value?.status !== res.aiStatus) {
        patchActive({
          status: res.aiStatus,
          events: [
            ...(ticket.value?.events || []),
            {
              id: `local-${crypto.randomUUID()}`,
              __key: `status-${crypto.randomUUID()}`,
              type: "status_changed",
              actor_id: actorId,
              created_at: new Date().toISOString(),
              data: { from: ticket.value?.status, to: res.aiStatus, ai: true },
            },
          ],
        });
      }
    }

    if (files.length) {
      void (async () => {
        try {
          const uploaded = await uploadPreparedTicketAttachments(prepareTicketCommentAttachmentUploads(orgId(), ticketId, res.commentId, files));
          if (!uploaded.length) return;
          const attachmentRes = await apiFetch<{ ok: boolean; attachments: any[] }>(`/api/tickets/${ticketId}/comment/${res.commentId}/attachments`, {
            method: "POST",
            body: { attachments: uploaded },
          });
          if (localAttachments.length && isActive) {
            const commentAttachments = { ...(ticket.value?.comment_attachments || {}) };
            const keep = new Set((commentAttachments[res.commentId] || []).map((a: any) => `${a?.name}::${a?.size}`));
            commentAttachments[res.commentId] = (attachmentRes.attachments || []).filter((a: any) => keep.has(`${a?.name}::${a?.size}`));
            patchActive({ comment_attachments: commentAttachments });
            localAttachments.forEach((a) => a.url && URL.revokeObjectURL(a.url));
          }
        } catch {}
      })();
    }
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
    select,
    selectByNumber,
    patchActive,
    useList,
    useDetail,
    update,
    create,
    refreshList,
    reload,
    syncList,
    removeFromList,
    mergeFiles,
    dropFile,
    uploadAttachments,
    uploadDetailAttachments,
    removeAttachmentFromTicket,
    addComment,
    removeCommentAttachment,
  };
};
