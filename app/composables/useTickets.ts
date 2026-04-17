export const useTickets = () => {
  const { users: workspaceUsers, me } = useWorkspace();
  const tickets = useState<any[]>("tickets:list", () => []);
  const selectedId = useState<string | number | null>("tickets:selectedId", () => null);
  const detailRaw = useState<any | null>("tickets:detail", () => null);
  const detailCache = useState<Record<string, any>>("tickets:detailCache", () => ({}));
  const detail = computed(() => {
    if (selectedId.value == null) return null;
    const id = String(selectedId.value);
    const source = detailRaw.value ?? tickets.value.find((t) => String(t.id) === id) ?? null;
    if (!source) return null;

    const allUsers = [...workspaceUsers.value, ...(me.value ? [me.value] : [])];
    const byId = Object.fromEntries(allUsers.filter((u) => u?.auth_user_id).map((u) => [u.auth_user_id, u]));
    const userMap = { ...byId, ...(source.user_map || {}) };

    return {
      ...source,
      created_by_user: source.created_by_user ?? (source.created_by ? (userMap[source.created_by] ?? null) : null),
      assigned_to_user: source.assigned_to_user ?? (source.assigned_to ? (userMap[source.assigned_to] ?? null) : null),
      user_map: userMap,
      ticket_seen_by: (source.ticket_seen_by || []).map((v: any) => ({ ...v, user: v?.user ?? (v?.user_id ? (userMap[v.user_id] ?? null) : null) })).filter((v: any) => v.user),
    };
  });

  const { prepareTicketAttachmentUploads, prepareTicketCommentAttachmentUploads, uploadPreparedTicketAttachments } = useFileStorage();

  const orgId = () => {
    const id = me.value?.org_id;
    if (!id) throw new Error("Organization not found");
    return id;
  };

  const addAttachments = (current: File[], picked: Iterable<File>) => {
    const next = [...current];
    const seen = new Set(next.map((f) => `${f.name}-${f.size}-${f.lastModified}`));
    for (const f of picked) {
      const key = `${f.name}-${f.size}-${f.lastModified}`;
      if (seen.has(key)) continue;
      seen.add(key);
      next.push(f);
    }
    return next;
  };

  const removeAttachment = (current: File[], index: number) => current.filter((_, i) => i !== index);

  const setSelectedId = (id: string | number | null) => {
    selectedId.value = id;
    if (id == null) return;
    const sid = String(id);
    const index = tickets.value.findIndex((t) => String(t.id) === sid);
    if (index > -1 && tickets.value[index].is_unread) tickets.value[index] = { ...tickets.value[index], is_unread: false };
  };

  const updateDetail = (partial: Record<string, any>) => {
    if (!detailRaw.value?.id) return;
    detailRaw.value = { ...detailRaw.value, ...partial };
    detailCache.value[String(detailRaw.value.id)] = detailRaw.value;
    const index = tickets.value.findIndex((t) => t.id === detailRaw.value.id);
    if (index > -1) tickets.value[index] = { ...tickets.value[index], ...detailRaw.value };
  };

  const useTicketsList = () => {
    const loaded = useState("tickets:loaded", () => false);
    const pending = ref(false);
    const fetch = async () => {
      if (pending.value || loaded.value) return;
      pending.value = true;
      try {
        tickets.value = (await $fetch<{ tickets?: any[] }>("/api/tickets"))?.tickets ?? [];
        loaded.value = true;
      } finally {
        pending.value = false;
      }
    };
    void fetch();
    return { pending };
  };

  const useTicketDetail = () => {
    const pending = ref(false);
    const fetch = async () => {
      if (selectedId.value == null) return;
      const id = String(selectedId.value);
      pending.value = true;
      try {
        const ticket = (await $fetch<{ ticket?: any }>(`/api/tickets/${id}`))?.ticket;
        if (!ticket?.id) return;
        detailRaw.value = ticket;
        detailCache.value[id] = ticket;
        const index = tickets.value.findIndex((t) => t.id === ticket.id);
        if (index > -1) tickets.value[index] = { ...tickets.value[index], ...ticket };
      } finally {
        pending.value = false;
      }
    };
    watch(
      selectedId,
      (id) => {
        if (id == null) {
          detailRaw.value = null;
          return;
        }
        const cached = detailCache.value[String(id)];
        if (cached) {
          detailRaw.value = cached;
          return;
        }
        detailRaw.value = null;
        void fetch();
      },
      { immediate: true },
    );
    return { pending };
  };

  const patchTicket = async (body: Record<string, any>, id: string | number | null = detail.value?.id ?? selectedId.value) => {
    if (id == null) return null;
    const res = await $fetch<{ ticket?: any }>(`/api/tickets/${id}`, { method: "PATCH", body });
    if (res?.ticket?.id) {
      detailRaw.value = res.ticket;
      detailCache.value[String(res.ticket.id)] = res.ticket;
      const index = tickets.value.findIndex((t) => t.id === res.ticket.id);
      if (index > -1) tickets.value[index] = { ...tickets.value[index], ...res.ticket };
      return res;
    }
    if (String(detail.value?.id ?? "") === String(id)) updateDetail(body);
    else {
      const index = tickets.value.findIndex((t) => t.id === id);
      if (index > -1) tickets.value[index] = { ...tickets.value[index], ...body };
    }
    return res;
  };

  const uploadTicketAttachments = async (ticketId: string, files: File[]) => {
    if (!files.length) return [] as TicketAttachmentUpload[];
    const prepared = prepareTicketAttachmentUploads(orgId(), ticketId, files);
    const uploaded = await uploadPreparedTicketAttachments(prepared);
    if (!uploaded.length) return uploaded;
    await $fetch(`/api/tickets/${ticketId}/attachments`, { method: "POST", body: { attachments: uploaded } });
    return uploaded;
  };

  const uploadDetailAttachments = async (ticketId: string, files: File[], actor?: any) => {
    if (!files.length) return [] as any[];
    const prepared = prepareTicketAttachmentUploads(orgId(), ticketId, files);
    const active = String(detail.value?.id ?? "") === String(ticketId);
    if (active) {
      const current = detail.value?.attachments || [];
      updateDetail({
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
        attachment_count: Number(detail.value?.attachment_count ?? current.length) + prepared.length,
      });
    }
    await uploadPreparedTicketAttachments(prepared);
    const res = await $fetch<{ ok: boolean; attachments: any[] }>(`/api/tickets/${ticketId}/attachments`, {
      method: "POST",
      body: { attachments: prepared.map(({ file: _f, ...a }) => a) },
    });
    if (active) {
      const byPath = new Map((res.attachments || []).map((a: any) => [a.path, a]));
      updateDetail({ attachments: (detail.value?.attachments || []).map((a: any) => byPath.get(a.path) ?? a) });
    }
    return res.attachments || [];
  };

  const deleteAttachment = async (ticketId: string, attachmentId: string) => {
    if (String(detail.value?.id ?? "") === String(ticketId)) {
      const current = detail.value?.attachments || [];
      const attachments = current.filter((a: any) => a.id !== attachmentId);
      updateDetail({ attachments, attachment_count: Math.max(0, Number(detail.value?.attachment_count ?? current.length) - (current.length - attachments.length)) });
    }
    await $fetch(`/api/tickets/${ticketId}/attachments/${attachmentId}`, { method: "DELETE" });
  };

  const addDetailComment = async ({ ticketId, body, files, actor }: { ticketId: string; body: string; files: File[]; actor?: any }) => {
    const message = body.trim();
    if (!message) return null;
    const localId = `local-${crypto.randomUUID()}`;
    const stableKey = `comment-${localId}`;
    const actorId = actor?.auth_user_id ?? actor?.id ?? detail.value?.created_by_user?.auth_user_id ?? null;
    const localAttachments = files.map((f, i) => ({ id: `local-${localId}-${i}`, name: f.name, size: f.size, mime: f.type || undefined, url: URL.createObjectURL(f) }));
    const active = String(detail.value?.id ?? "") === String(ticketId);
    if (active) {
      const userMap = { ...(detail.value?.user_map || {}) };
      const commentAttachments = { ...(detail.value?.comment_attachments || {}) };
      if (actor && actorId && !userMap[actorId]) userMap[actorId] = actor;
      if (localAttachments.length) commentAttachments[localId] = localAttachments;
      updateDetail({
        user_map: userMap,
        comments: [
          ...(detail.value?.comments || []),
          { id: localId, __key: stableKey, type: "comment", actor_id: actorId, created_at: new Date().toISOString(), updated_at: null, data: { commentId: localId, message } },
        ],
        comment_attachments: commentAttachments,
        comment_count: Number(detail.value?.comment_count ?? 0) + 1,
      });
    }

    const res = await $fetch<{ ok: boolean; commentId: string }>(`/api/tickets/${ticketId}/comment`, { method: "POST", body: { body: message, attachments: [] } });

    if (active) {
      updateDetail({
        comments: (detail.value?.comments || []).map((item: any) =>
          item.id !== localId ? item : { ...item, id: res.commentId, __key: stableKey, data: { ...(item.data || {}), commentId: res.commentId } },
        ),
      });
      if (detail.value?.comment_attachments?.[localId]) {
        const commentAttachments = { ...(detail.value?.comment_attachments || {}) };
        commentAttachments[res.commentId] = commentAttachments[localId];
        delete commentAttachments[localId];
        updateDetail({ comment_attachments: commentAttachments });
      }
    }

    if (files.length) {
      void (async () => {
        try {
          const uploaded = await uploadPreparedTicketAttachments(prepareTicketCommentAttachmentUploads(orgId(), ticketId, res.commentId, files));
          if (!uploaded.length) return;
          const attachmentRes = await $fetch<{ ok: boolean; attachments: any[] }>(`/api/tickets/${ticketId}/comment/${res.commentId}/attachments`, {
            method: "POST",
            body: { attachments: uploaded },
          });
          if (localAttachments.length && active) {
            const commentAttachments = { ...(detail.value?.comment_attachments || {}) };
            const keep = new Set((commentAttachments[res.commentId] || []).map((a: any) => `${a?.name ?? ""}::${a?.size ?? ""}`));
            commentAttachments[res.commentId] = (attachmentRes.attachments || []).filter((a: any) => keep.has(`${a?.name ?? ""}::${a?.size ?? ""}`));
            updateDetail({ comment_attachments: commentAttachments });
            localAttachments.forEach((a) => a.url && URL.revokeObjectURL(a.url));
          }
        } catch {}
      })();
    }

    return { commentId: res.commentId, localId, stableKey };
  };

  const deleteCommentAttachment = async (ticketId: string, commentId: string, attachment: any) => {
    if (attachment?.url) URL.revokeObjectURL(attachment.url);
    if (String(detail.value?.id ?? "") === String(ticketId) && detail.value?.comment_attachments?.[commentId]) {
      const commentAttachments = { ...(detail.value.comment_attachments || {}) };
      commentAttachments[commentId] = (commentAttachments[commentId] || []).filter((a: any) => a.id !== attachment.id);
      if (!commentAttachments[commentId]?.length) delete commentAttachments[commentId];
      updateDetail({ comment_attachments: commentAttachments });
    }
    if (!attachment?.path || String(attachment?.id || "").startsWith("local-")) return;
    await $fetch(`/api/tickets/${ticketId}/comment/${commentId}/${attachment.id}`, { method: "DELETE" });
  };

  const createTicket = async ({ description, priority, assignedTo }: NewTicketPayload): Promise<NewTicket> => {
    const res = await $fetch<{ ok: true; id: string; title: string; number: number }>("/api/tickets", { method: "POST", body: { description, priority, assignedTo } });
    return { id: res.id, title: res.title, number: res.number };
  };

  return {
    tickets,
    selectedId,
    detail,
    setSelectedId,
    updateDetail,
    useTicketsList,
    useTicketDetail,
    patchTicket,
    createTicket,
    addAttachments,
    removeAttachment,
    uploadTicketAttachments,
    uploadDetailAttachments,
    deleteAttachment,
    addDetailComment,
    deleteCommentAttachment,
  };
};
