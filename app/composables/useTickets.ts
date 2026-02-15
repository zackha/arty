export const useTickets = () => {
  const tickets = useState<any[]>("tickets:list", () => []);
  const selectedId = useState<string | number | null>("tickets:selectedId", () => null);
  const detail = useState<any | null>("tickets:detail", () => null);
  const supabase = useSupabaseClient();

  const setTickets = (next: any[] | null | undefined) => {
    tickets.value = next ?? [];
  };

  const setSelectedId = (id: string | number | null) => {
    selectedId.value = id;
  };

  const upsertInList = (next: any) => {
    if (!next?.id) return;
    const idx = tickets.value.findIndex((t) => t.id === next.id);
    if (idx < 0) return;
    tickets.value[idx] = { ...tickets.value[idx], ...next };
  };

  const setDetail = (next: any | null | undefined) => {
    detail.value = next ?? null;
    if (detail.value) upsertInList(detail.value);
  };

  const updateDetail = (partial: Record<string, any>) => {
    if (!detail.value) return;
    const next = { ...detail.value, ...partial };
    detail.value = next;
    upsertInList(next);
  };

  const useTicketsList = () =>
    useLazyFetch<{ tickets?: any[] }>("/api/tickets", {
      key: "tickets:list",
      default: () => ({ tickets: [] }),
      transform: (res) => {
        setTickets(res?.tickets);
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
        setDetail(res?.ticket ?? null);
        return res;
      },
    });

  const patchTicket = async (body: Record<string, any>, id: string | number | null = detail.value?.id ?? selectedId.value) => {
    if (!id) return null;
    const res = await $fetch<{ ticket?: any }>(`/api/tickets/${id}`, { method: "PATCH", body });
    if (res?.ticket) {
      setDetail(res.ticket);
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
  type CreateTicketPayload = {
    description: string;
    priority: string;
    assignedTo: string;
    files?: File[];
    onCreated?: (ticket: { id: string; title: string; number: number }) => void;
  };

  const uploadTicketAttachments = async (ticketId: string, files: File[]) => {
    if (!files.length) return [] as Uploaded[];
    for (const f of files) if (f.size > MAX_ATTACHMENT_SIZE) throw new Error(`1MB üstü dosya: ${f.name}`);

    const bucket = supabase.storage.from("ticket-attachments");
    const uploaded = await Promise.all(
      files.map(async (f) => {
        const path = `tickets/${ticketId}/${crypto.randomUUID()}-${safeName(f.name)}`;
        const { error } = await bucket.upload(path, f, { upsert: false, contentType: f.type || undefined });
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

  const createTicket = async ({ description, priority, assignedTo, files = [], onCreated }: CreateTicketPayload) => {
    const res = await $fetch<{ ok: true; id: string; title: string; number: number }>("/api/tickets", {
      method: "POST",
      body: { description, priority, assignedTo },
    });

    const created = { id: res.id, title: res.title, number: res.number };
    onCreated?.(created);

    const uploaded = await uploadTicketAttachments(res.id, files);

    return {
      ...created,
      uploadedCount: uploaded.length,
    };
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
  };
};
