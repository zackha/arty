export const useTickets = () => {
  const { users: workspaceUsers, me } = useWorkspace();
  const tickets = useState<any[]>("tickets:list", () => []);
  const selectedId = useState<string | number | null>("tickets:selectedId", () => null);
  const detailMap = useState<Record<string, any>>("tickets:detailMap", () => ({}));
  const listLoaded = useState("tickets:list:loaded", () => false);
  const detailLoaded = useState<Record<string, boolean>>("tickets:detail:loaded", () => ({}));
  const sessionReadIds = useState<string[]>("tickets:sessionReadIds", () => []);
  const detail = computed(() => {
    if (selectedId.value == null) return null;
    const id = String(selectedId.value);
    const source = detailMap.value[id] ?? tickets.value.find((ticket) => String(ticket.id) === id) ?? null;
    if (!source) return null;

    const allUsers = [...workspaceUsers.value, ...(me.value ? [me.value] : [])];
    const byId = Object.fromEntries(allUsers.filter((user) => user?.auth_user_id).map((user) => [user.auth_user_id, user]));
    const userMap = { ...byId, ...(source.user_map || {}) };

    return {
      ...source,
      created_by_user: source.created_by_user ?? (source.created_by ? (userMap[source.created_by] ?? null) : null),
      assigned_to_user: source.assigned_to_user ?? (source.assigned_to ? (userMap[source.assigned_to] ?? null) : null),
      user_map: userMap,
      ticket_seen_by: (source.ticket_seen_by || [])
        .map((view: any) => ({
          ...view,
          user: view?.user ?? (view?.user_id ? (userMap[view.user_id] ?? null) : null),
        }))
        .filter((view: any) => view.user),
    };
  });
  const { prepareTicketAttachmentUploads, prepareTicketCommentAttachmentUploads, uploadPreparedTicketAttachments } = useFileStorage();

  const ticketAttachmentOrgId = () => {
    const orgId = me.value?.org_id;
    if (!orgId) throw new Error("Organization not found");
    return orgId;
  };

  const addAttachments = (current: File[], picked: Iterable<File>) => {
    const next = [...current];
    const seen = new Set(next.map((file) => `${file.name}-${file.size}-${file.lastModified}`));
    for (const file of picked) {
      const key = `${file.name}-${file.size}-${file.lastModified}`;
      if (seen.has(key)) continue;
      seen.add(key);
      next.push(file);
    }
    return next;
  };

  const removeAttachment = (current: File[], index: number) => current.filter((_, itemIndex) => itemIndex !== index);

  const setSelectedId = (id: string | number | null) => {
    selectedId.value = id;
    if (id != null) {
      const sid = String(id);
      if (!sessionReadIds.value.includes(sid)) sessionReadIds.value.push(sid);
      const index = tickets.value.findIndex((t) => String(t.id) === sid);
      if (index > -1 && tickets.value[index].is_unread) {
        tickets.value[index] = { ...tickets.value[index], is_unread: false };
      }
    }
  };

  const updateDetail = (partial: Record<string, any>) => {
    if (!detail.value?.id) return;
    detailMap.value[String(detail.value.id)] = { ...detail.value, ...partial };
    const index = tickets.value.findIndex((ticket) => ticket.id === detail.value.id);
    if (index > -1) tickets.value[index] = { ...tickets.value[index], ...detailMap.value[String(detail.value.id)] };
  };

  const useTicketsList = () => {
    const pending = ref(false);
    const refresh = async (force = false) => {
      if (pending.value || (listLoaded.value && !force)) return;
      pending.value = true;
      try {
        const incoming = (await $fetch<{ tickets?: any[] }>("/api/tickets"))?.tickets ?? [];
        const readSet = new Set(sessionReadIds.value);
        tickets.value = incoming.map((t) => (readSet.has(String(t.id)) ? { ...t, is_unread: false } : t));
        listLoaded.value = true;
      } finally {
        pending.value = false;
      }
    };
    void refresh();
    return { pending, refresh };
  };

  const useTicketDetail = () => {
    const pending = ref(false);
    const refresh = async (force = false) => {
      if (selectedId.value == null) return;
      const id = String(selectedId.value);
      if (pending.value || (detailLoaded.value[id] && !force)) return;
      pending.value = true;
      try {
        const ticket = (await $fetch<{ ticket?: any }>(`/api/tickets/${id}`))?.ticket;
        if (!ticket?.id) return;
        detailMap.value[id] = ticket;
        detailLoaded.value[id] = true;
        const index = tickets.value.findIndex((item) => item.id === ticket.id);
        if (index > -1) tickets.value[index] = { ...tickets.value[index], ...ticket };
      } finally {
        pending.value = false;
      }
    };
    watch(selectedId, () => void refresh(), { immediate: true });
    return { pending, refresh };
  };

  const patchTicket = async (body: Record<string, any>, id: string | number | null = detail.value?.id ?? selectedId.value) => {
    if (id == null) return null;
    const res = await $fetch<{ ticket?: any }>(`/api/tickets/${id}`, { method: "PATCH", body });
    if (res?.ticket?.id) {
      detailMap.value[String(res.ticket.id)] = res.ticket;
      const index = tickets.value.findIndex((ticket) => ticket.id === res.ticket.id);
      if (index > -1) tickets.value[index] = { ...tickets.value[index], ...res.ticket };
      return res;
    }
    if (String(detail.value?.id ?? "") === String(id)) updateDetail(body);
    else {
      const index = tickets.value.findIndex((ticket) => ticket.id === id);
      if (index > -1) tickets.value[index] = { ...tickets.value[index], ...body };
    }
    return res;
  };

  const uploadTicketAttachments = async (ticketId: string, files: File[]) => {
    if (!files.length) return [] as TicketAttachmentUpload[];
    const prepared = prepareTicketAttachmentUploads(ticketAttachmentOrgId(), ticketId, files);
    const uploaded = await uploadPreparedTicketAttachments(prepared);
    if (!uploaded.length) return uploaded;
    await $fetch(`/api/tickets/${ticketId}/attachments`, {
      method: "POST",
      body: { attachments: uploaded },
    });
    return uploaded;
  };

  const uploadDetailAttachments = async (ticketId: string, files: File[], actor?: any) => {
    if (!files.length) return [] as any[];
    const prepared = prepareTicketAttachmentUploads(ticketAttachmentOrgId(), ticketId, files);
    const active = String(detail.value?.id ?? "") === String(ticketId);
    if (active) {
      const current = detail.value?.attachments || [];
      updateDetail({
        attachments: [
          ...current,
          ...prepared.map(({ file, ...attachment }) => ({
            id: `local-${crypto.randomUUID()}`,
            path: attachment.path,
            name: attachment.name,
            size: attachment.size,
            mime: attachment.mime ?? null,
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
      body: { attachments: prepared.map(({ file: _file, ...attachment }) => attachment) },
    });
    if (active) {
      const byPath = new Map((res.attachments || []).map((attachment: any) => [attachment.path, attachment]));
      updateDetail({
        attachments: (detail.value?.attachments || []).map((attachment: any) => byPath.get(attachment.path) ?? attachment),
      });
    }
    return res.attachments || [];
  };

  const deleteAttachment = async (ticketId: string, attachmentId: string) => {
    if (String(detail.value?.id ?? "") === String(ticketId)) {
      const current = detail.value?.attachments || [];
      const attachments = current.filter((attachment: any) => attachment.id !== attachmentId);
      updateDetail({
        attachments,
        attachment_count: Math.max(0, Number(detail.value?.attachment_count ?? current.length) - (current.length - attachments.length)),
      });
    }
    await $fetch(`/api/tickets/${ticketId}/attachments/${attachmentId}`, { method: "DELETE" });
  };

  const addDetailComment = async ({ ticketId, body, files, actor }: { ticketId: string; body: string; files: File[]; actor?: any }) => {
    const message = body.trim();
    if (!message) return null;
    const localId = `local-${crypto.randomUUID()}`;
    const stableKey = `comment-${localId}`;
    const actorId = actor?.auth_user_id ?? actor?.id ?? detail.value?.created_by_user?.auth_user_id ?? null;
    const localAttachments = files.map((file, index) => ({
      id: `local-${localId}-${index}`,
      name: file.name,
      size: file.size,
      mime: file.type || undefined,
      url: URL.createObjectURL(file),
    }));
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
          {
            id: localId,
            __key: stableKey,
            type: "comment",
            actor_id: actorId,
            created_at: new Date().toISOString(),
            updated_at: null,
            data: { commentId: localId, message },
          },
        ],
        comment_attachments: commentAttachments,
        comment_count: Number(detail.value?.comment_count ?? 0) + 1,
      });
    }

    const res = await $fetch<{ ok: boolean; commentId: string }>(`/api/tickets/${ticketId}/comment`, {
      method: "POST",
      body: { body: message, attachments: [] },
    });

    if (active) {
      updateDetail({
        comments: (detail.value?.comments || []).map((item: any) =>
          item.id !== localId
            ? item
            : {
                ...item,
                id: res.commentId,
                __key: stableKey,
                data: {
                  ...(item.data || {}),
                  commentId: res.commentId,
                },
              },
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
          const uploaded = await uploadPreparedTicketAttachments(prepareTicketCommentAttachmentUploads(ticketAttachmentOrgId(), ticketId, res.commentId, files));
          if (!uploaded.length) return;
          const attachmentRes = await $fetch<{ ok: boolean; attachments: any[] }>(`/api/tickets/${ticketId}/comment/${res.commentId}/attachments`, {
            method: "POST",
            body: { attachments: uploaded },
          });
          if (localAttachments.length && active) {
            const commentAttachments = { ...(detail.value?.comment_attachments || {}) };
            const keep = new Set((commentAttachments[res.commentId] || []).map((attachment: any) => `${attachment?.name ?? ""}::${attachment?.size ?? ""}`));
            commentAttachments[res.commentId] = (attachmentRes.attachments || []).filter((attachment: any) => keep.has(`${attachment?.name ?? ""}::${attachment?.size ?? ""}`));
            updateDetail({ comment_attachments: commentAttachments });
            localAttachments.forEach((attachment) => attachment.url && URL.revokeObjectURL(attachment.url));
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
      commentAttachments[commentId] = (commentAttachments[commentId] || []).filter((item: any) => item.id !== attachment.id);
      if (!commentAttachments[commentId]?.length) delete commentAttachments[commentId];
      updateDetail({ comment_attachments: commentAttachments });
    }
    if (!attachment?.path || String(attachment?.id || "").startsWith("local-")) return;
    await $fetch(`/api/tickets/${ticketId}/comment/${commentId}/${attachment.id}`, { method: "DELETE" });
  };

  const createTicket = async ({ description, priority, assignedTo }: NewTicketPayload): Promise<NewTicket> => {
    const res = await $fetch<{ ok: true; id: string; title: string; number: number }>("/api/tickets", {
      method: "POST",
      body: { description, priority, assignedTo },
    });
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
