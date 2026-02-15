export const useTickets = () => {
  const tickets = useState<any[]>("tickets:list", () => []);
  const selectedId = useState<string | number | null>("tickets:selectedId", () => null);
  const detail = useState<any | null>("tickets:detail", () => null);
  const supabase = useSupabaseClient();

  const setSelectedId = (id: string | number | null) => (selectedId.value = id);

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
      default: () => ({ ticket: null }),
      transform: (res) => {
        detail.value = res?.ticket ?? null;
        if (detail.value) upsertInList(detail.value);
        return res;
      },
    });

  const patchTicket = async (body: Record<string, any>, id: string | number | null = detail.value?.id ?? selectedId.value) => {
    if (!id) return null;
    const res = await $fetch<{ ticket?: any }>(`/api/tickets/${id}`, { method: "PATCH", body });
    if (res?.ticket) {
      detail.value = res.ticket;
      upsertInList(res.ticket);
      return res;
    }
    if (String(detail.value?.id ?? "") === String(id)) {
      updateDetail(body);
    } else {
      upsertInList({ id, ...body });
    }
    return res;
  };

  const MAX_ATTACHMENT_SIZE = 1024 * 1024;
  const safeName = (s: string) => s.replace(/[^\w.\-() ]+/g, "_");

  type Uploaded = { path: string; name: string; size: number; mime?: string };
  type NewTicketPayload = { description: string; priority: string; assignedTo: string };
  type NewTicket = { id: string; title: string; number: number };

  const uploadTicketAttachments = async (ticketId: string, files: File[]) => {
    if (!files.length) return [] as Uploaded[];
    for (const f of files) if (f.size > MAX_ATTACHMENT_SIZE) throw new Error(`1MB üstü dosya: ${f.name}`);

    const uploaded = await Promise.all(
      files.map(async (f) => {
        const path = `tickets/${ticketId}/${crypto.randomUUID()}-${safeName(f.name)}`;
        const { error } = await supabase.storage.from("ticket-attachments").upload(path, f, { upsert: false, contentType: f.type || undefined });
        if (error) throw new Error(error.message);
        return { path, name: f.name, size: f.size, mime: f.type || undefined } satisfies Uploaded;
      }),
    );

    if (uploaded.length) {
      await $fetch(`/api/tickets/${ticketId}/attachments`, {
        method: "POST",
        body: { attachments: uploaded },
      });
    }
    return uploaded;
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
    uploadTicketAttachments,
  };
};
