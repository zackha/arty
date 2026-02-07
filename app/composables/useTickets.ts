export const useTickets = () => {
  const tickets = useState<any[]>("tickets:list", () => []);
  const selectedId = useState<string | number | null>("tickets:selectedId", () => null);
  const detail = useState<any | null>("tickets:detail", () => null);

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

  return {
    tickets,
    selectedId,
    detail,
    setSelectedId,
    updateDetail,
    useTicketsList,
    useTicketDetail,
    patchTicket,
  };
};
