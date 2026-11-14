// The signed-in person's daily brief (/api/brief) and its one-tap actions. An action waits a few seconds before it
// is sent: a posted comment has already notified people, so "Geri al" can only work before it leaves.
const UNDO_MS = 5000;

type Pending = { ticketId: string; label: string; timer: ReturnType<typeof setTimeout>; send: () => Promise<unknown> };
let pending: Pending[] = [];
// What "Geri al" takes back, newest last: actions still waiting (several for "Kapat" on finished work), or a put-off
let history: { ticketIds: string[]; actions?: Pending[] }[] = [];
let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useDailyBrief = () => {
  const apiFetch = useRequestFetch();
  const { me, userMap } = useWorkspace();
  const pane = useState("pane");

  const data = useState<DailyBriefData | null>("brief:data", () => null);
  // On until the brief says the organization turned it off (it's on by default), so the rail shows its button from
  // the first paint
  const enabled = useState("brief:enabled", () => true);
  const open = useState("brief:open", () => false);
  // Tickets acted on or put off in this session, kept out of the lists until the next reading reflects them
  const hidden = useState<string[]>("brief:hidden", () => []);
  const acted = useState("brief:acted", () => 0);
  const toast = useState<string | null>("brief:toast", () => null);

  const load = async () => {
    const res = await apiFetch("/api/brief", { query: { today: localToday() } }).catch(() => null);
    if (!res) return false;
    enabled.value = res.enabled;
    data.value = res.enabled ? res : null;
    return true;
  };

  // "Yarın tekrar sor" hides a ticket for the rest of the day, on this device
  const snoozeKey = () => `brief:snoozed:${me.value?.auth_user_id ?? ""}`;
  const snoozed = (): string[] => {
    try {
      const saved = JSON.parse(localStorage.getItem(snoozeKey()) ?? "{}");
      return saved.day === localToday() ? saved.ids : [];
    } catch {
      return [];
    }
  };
  const saveSnoozed = (ids: string[]) => {
    try {
      localStorage.setItem(snoozeKey(), JSON.stringify({ day: localToday(), ids }));
    } catch {}
  };

  const visible = (items: DailyBriefItem[]) => {
    const away = new Set([...hidden.value, ...(import.meta.client ? snoozed() : [])]);
    return items.filter((i) => !away.has(i.ticket_id));
  };
  const expected = computed(() => visible(data.value?.expected ?? []));
  const done = computed(() => visible(data.value?.done ?? []));
  const stuck = computed(() => visible(data.value?.stuck ?? []));

  const showToast = (text: string) => {
    toast.value = text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.value = null), UNDO_MS);
  };

  const run = async (p: Pending) => {
    pending = pending.filter((x) => x !== p);
    try {
      await p.send();
    } catch {
      hidden.value = hidden.value.filter((id) => id !== p.ticketId);
      acted.value--;
      push.error(`${p.label} gönderilemedi.`);
    }
  };

  // The brief opens over any pane, the ticket shows on its own
  const openTicket = (item: DailyBriefItem | { number: number }) => {
    close();
    pane.value = "tickets";
    void navigateTo(`/ticket/${item.number}`);
  };

  // keepalive lets an action still go out when it is sent as the window closes
  const queue = (item: DailyBriefItem, button: BriefButton): Pending => {
    const send = () =>
      button.body
        ? apiFetch(`/api/tickets/${item.ticket_id}/comment`, { method: "POST", body: { body: button.body, attachments: [] }, keepalive: true })
        : apiFetch(`/api/tickets/${item.ticket_id}`, { method: "PATCH", body: { status: button.status }, keepalive: true });
    const p: Pending = { ticketId: item.ticket_id, label: button.done, send, timer: setTimeout(() => void run(p), UNDO_MS) };
    pending.push(p);
    return p;
  };

  // One button for one ticket, or the same kind of button for several ("Kapat" on finished work), taken back together
  const act = (items: DailyBriefItem[], buttonFor: (item: DailyBriefItem) => BriefButton, toastText?: string) => {
    const first = buttonFor(items[0]!);
    if (first.open) return openTicket(items[0]!);
    const actions = items.map((item) => queue(item, buttonFor(item)));
    history.push({ ticketIds: items.map((i) => i.ticket_id), actions });
    hidden.value = [...hidden.value, ...items.map((i) => i.ticket_id)];
    acted.value += items.length;
    showToast(toastText ?? first.done);
  };

  const snooze = (item: DailyBriefItem) => {
    saveSnoozed([...snoozed(), item.ticket_id]);
    history.push({ ticketIds: [item.ticket_id] });
    hidden.value = [...hidden.value, item.ticket_id];
    showToast("Yarın tekrar sorulacak");
  };

  // Takes back the latest actions that haven't been sent yet, or the latest put-off
  const undo = () => {
    const last = history.pop();
    if (!last) return;
    if (last.actions) {
      const waiting = last.actions.filter((p) => pending.includes(p));
      if (!waiting.length) return;
      for (const p of waiting) clearTimeout(p.timer);
      pending = pending.filter((p) => !waiting.includes(p));
      acted.value -= waiting.length;
    } else saveSnoozed(snoozed().filter((id) => !last.ticketIds.includes(id)));
    hidden.value = hidden.value.filter((id) => !last.ticketIds.includes(id));
    toast.value = null;
  };

  // Closing the brief sends what is still waiting, so nothing is lost with the window
  const flush = () => {
    for (const p of [...pending]) {
      clearTimeout(p.timer);
      void run(p);
    }
  };

  const show = () => {
    open.value = true;
    void load();
  };
  function close() {
    flush();
    open.value = false;
  }

  const nameOf = (id: string) => personName(userMap.value.get(id));

  return { data, enabled, open, expected, done, stuck, acted, toast, load, show, close, act, snooze, undo, flush, openTicket, nameOf };
};
