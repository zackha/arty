export const useTickets = () => {
  const tickets = useState<any[]>("tickets:list", () => []);
  const selectedId = useState<string | number | null>("tickets:selectedId", () => null);
  const detail = useState<any | null>("tickets:detail", () => null);
  const detailMap = useState<Record<string, any>>("tickets:detailMap", () => ({}));
  const { prepareTicketAttachmentUploads, prepareTicketCommentAttachmentUploads, uploadPreparedTicketAttachments } = useFileStorage();

  const nowIso = () => new Date().toISOString();

  const removeById = <T extends { id: any }>(list: T[] = [], id: any) => list.filter((item) => item.id !== id);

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

  const clearAttachments = () => [] as File[];

  const removeAttachmentFromMap = (map: Record<string, any[]>, key: string, attachmentId: string) => {
    const next = { ...(map || {}) };
    if (!next[key]) return next;
    next[key] = removeById(next[key], attachmentId);
    if (!next[key].length) delete next[key];
    return next;
  };

  const isActiveDetail = (ticketId: string | number) => String(detail.value?.id ?? "") === String(ticketId);

  const getActorId = (actor?: any, fallback?: string | null) => actor?.auth_user_id ?? actor?.id ?? fallback ?? null;

  const setSelectedId = (id: string | number | null) => {
    selectedId.value = id;
    detail.value = id ? (detailMap.value[String(id)] ?? null) : null;
  };

  const upsertInList = (next: any) => {
    const id = next?.id;
    if (!id) return;
    const index = tickets.value.findIndex((t) => t.id === id);
    if (index < 0) return;
    tickets.value[index] = { ...tickets.value[index], ...next };
  };

  const updateDetail = (partial: Record<string, any>) => {
    if (!detail.value) return;
    detail.value = { ...detail.value, ...partial };
    detailMap.value[String(detail.value.id)] = detail.value;
    upsertInList(detail.value);
  };

  const useTicketsList = () =>
    useLazyFetch<{ tickets?: any[] }>("/api/tickets", {
      key: "tickets:list",
      default: () => ({ tickets: [] }),
      transform: (res) => {
        tickets.value = res?.tickets ?? [];
        return res;
      },
    });

  const useTicketDetail = () =>
    useLazyFetch<{ ticket?: any }>(() => `/api/tickets/${selectedId.value}`, {
      key: () => `tickets:detail`,
      immediate: !!selectedId.value,
      watch: [selectedId],
      default: () => ({ ticket: selectedId.value ? (detailMap.value[String(selectedId.value)] ?? null) : null }),
      transform: (res) => {
        const ticket = res?.ticket;
        const ticketId = String(ticket?.id ?? "");
        if (ticketId) detailMap.value[ticketId] = ticket;
        if (!ticketId || String(selectedId.value) === ticketId) detail.value = ticket ?? null;
        if (ticket) upsertInList(ticket);
        return res;
      },
    });

  const patchTicket = async (body: Record<string, any>, id: string | number | null = detail.value?.id ?? selectedId.value) => {
    if (!id) return null;
    const res = await $fetch<{ ticket?: any }>(`/api/tickets/${id}`, { method: "PATCH", body });
    if (res?.ticket) {
      detail.value = res.ticket;
      detailMap.value[String(res.ticket.id)] = res.ticket;
      upsertInList(res.ticket);
      return res;
    }
    if (String(detail.value?.id ?? "") === String(id)) updateDetail(body);
    else upsertInList({ id, ...body });
    return res;
  };

  const uploadTicketAttachments = async (ticketId: string, files: File[]) => {
    if (!files.length) return [] as TicketAttachmentUpload[];
    const uploaded = await uploadPreparedTicketAttachments(prepareTicketAttachmentUploads(ticketId, files));
    if (!uploaded.length) return uploaded;
    await $fetch(`/api/tickets/${ticketId}/attachments`, {
      method: "POST",
      body: { attachments: uploaded },
    });
    return uploaded;
  };

  const uploadDetailAttachments = async (ticketId: string, files: File[], actor?: any) => {
    if (!files.length) return [] as any[];

    const preparedUploads = prepareTicketAttachmentUploads(ticketId, files);
    const attachments = preparedUploads.map(({ file: _file, ...attachment }) => attachment);

    if (isActiveDetail(ticketId)) {
      const current = detail.value?.attachments || [];
      const currentAttachmentCount = Number(detail.value?.attachment_count ?? current.length);
      const optimistic = attachments.map((attachment) => ({
        id: `local-${crypto.randomUUID()}`,
        path: attachment.path,
        name: attachment.name,
        size: attachment.size,
        mime: attachment.mime ?? null,
        created_at: nowIso(),
        uploader_id: getActorId(actor),
      }));

      updateDetail({
        attachments: [...current, ...optimistic],
        attachment_count: currentAttachmentCount + optimistic.length,
      });
    }

    await uploadPreparedTicketAttachments(preparedUploads);

    const res = await $fetch<{ ok: boolean; attachments: any[] }>(`/api/tickets/${ticketId}/attachments`, {
      method: "POST",
      body: { attachments },
    });

    if (isActiveDetail(ticketId)) {
      const current = detail.value?.attachments || [];
      const byPath = new Map((res.attachments || []).map((attachment: any) => [attachment.path, attachment]));
      updateDetail({ attachments: current.map((attachment: any) => byPath.get(attachment.path) ?? attachment) });
    }

    return res.attachments || [];
  };

  const deleteAttachment = async (ticketId: string, attachmentId: string) => {
    if (isActiveDetail(ticketId)) {
      const currentAttachments = detail.value?.attachments || [];
      const nextAttachments = removeById(currentAttachments, attachmentId);
      const currentAttachmentCount = Number(detail.value?.attachment_count ?? currentAttachments.length);
      const removed = Math.max(0, currentAttachments.length - nextAttachments.length);

      updateDetail({
        attachments: nextAttachments,
        attachment_count: Math.max(0, currentAttachmentCount - removed),
      });
    }

    await $fetch(`/api/tickets/${ticketId}/attachments/${attachmentId}`, { method: "DELETE" });
  };

  const addDetailComment = async ({ ticketId, body, files, actor }: { ticketId: string; body: string; files: File[]; actor?: any }) => {
    const trimmedBody = body.trim();
    if (!trimmedBody) return null;

    const localId = `local-${crypto.randomUUID()}`;
    const stableKey = `comment-${localId}`;
    const actorId = getActorId(actor, detail.value?.created_by_user?.auth_user_id);
    const localAttachments = files.map((file, index) => ({
      id: `local-${localId}-${index}`,
      name: file.name,
      size: file.size,
      mime: file.type || undefined,
      url: URL.createObjectURL(file),
    }));

    if (isActiveDetail(ticketId)) {
      const nextUserMap = { ...(detail.value?.user_map || {}) };
      if (actor && actorId && !nextUserMap[actorId]) nextUserMap[actorId] = actor;

      const nextTimeline = [
        ...(detail.value?.timeline || []),
        {
          id: localId,
          __key: stableKey,
          type: "comment",
          actor_id: actorId,
          created_at: nowIso(),
          data: { commentId: localId, message: trimmedBody },
        },
      ];

      const nextAttachments = { ...(detail.value?.comment_attachments || {}) };
      if (localAttachments.length) nextAttachments[localId] = localAttachments;

      updateDetail({
        user_map: nextUserMap,
        timeline: nextTimeline,
        comment_attachments: nextAttachments,
        comment_count: Number(detail.value?.comment_count ?? 0) + 1,
      });
    }

    const res = await $fetch<{ ok: boolean; commentId: string }>(`/api/tickets/${ticketId}/comment`, {
      method: "POST",
      body: { body: trimmedBody, attachments: [] },
    });

    if (isActiveDetail(ticketId)) {
      const optimistic = detail.value?.timeline?.find((item: any) => item.id === localId);
      if (optimistic?.data) {
        optimistic.data.commentId = res.commentId;
        optimistic.__key = stableKey;
      }

      if (detail.value?.comment_attachments?.[localId]) {
        const nextAttachments = { ...(detail.value?.comment_attachments || {}) };
        nextAttachments[res.commentId] = nextAttachments[localId];
        delete nextAttachments[localId];
        updateDetail({ comment_attachments: nextAttachments });
      }
    }

    const preparedUploads = prepareTicketCommentAttachmentUploads(ticketId, res.commentId, files);
    const uploadedAttachments = await uploadPreparedTicketAttachments(preparedUploads);

    let serverAttachments: any[] = [];
    if (uploadedAttachments.length) {
      const attachmentRes = await $fetch<{ ok: boolean; attachments: any[] }>(`/api/tickets/${ticketId}/comment/${res.commentId}/attachments`, {
        method: "POST",
        body: { attachments: uploadedAttachments },
      });
      serverAttachments = attachmentRes.attachments || [];
    }

    if (localAttachments.length && isActiveDetail(ticketId)) {
      const nextAttachments = { ...(detail.value?.comment_attachments || {}) };
      const current = nextAttachments[res.commentId] || [];
      const keep = new Set(current.map((attachment: any) => `${attachment?.name ?? ""}::${attachment?.size ?? ""}`));
      nextAttachments[res.commentId] = serverAttachments.filter((attachment: any) => keep.has(`${attachment?.name ?? ""}::${attachment?.size ?? ""}`));
      updateDetail({ comment_attachments: nextAttachments });
    }

    localAttachments.forEach((attachment) => attachment.url && URL.revokeObjectURL(attachment.url));

    return { commentId: res.commentId, localId, stableKey };
  };

  const deleteCommentAttachment = async (ticketId: string, commentId: string, attachment: any) => {
    const isLocal = !attachment?.path || String(attachment?.id || "").startsWith("local-");

    if (attachment?.url) URL.revokeObjectURL(attachment.url);

    if (isActiveDetail(ticketId) && detail.value?.comment_attachments?.[commentId]) {
      updateDetail({ comment_attachments: removeAttachmentFromMap(detail.value.comment_attachments, commentId, attachment.id) });
    }

    if (!isLocal) {
      await $fetch(`/api/tickets/${ticketId}/comment/${commentId}/${attachment.id}`, { method: "DELETE" });
    }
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
    clearAttachments,
    removeAttachmentFromMap,
    uploadTicketAttachments,
    uploadDetailAttachments,
    deleteAttachment,
    addDetailComment,
    deleteCommentAttachment,
  };
};
