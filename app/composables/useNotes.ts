export const NOTE_COLORS = ["#d6d6d8", "#fed5d7", "#fdd4e3", "#ffe3cd", "#c3f0de", "#c6eff9", "#c8dafb", "#e2d8fd"];

const timers = new Map<string, ReturnType<typeof setTimeout>>();

export const useNotes = () => {
  const apiFetch = useRequestFetch();
  const notes = useState<StickyNote[]>("notes", () => []);
  const loaded = useState("notes:loaded", () => false);

  // ── Fetch ─────────────────────────────────────────────────────────────────
  // The list loads in the browser only. `loading` comes from shared state, so the server and the hydrating client
  // both render the spinner (a local pending ref is false on the server and true on the client).
  const useList = () => {
    const pending = ref(false);
    const load = async () => {
      if (import.meta.server || pending.value || loaded.value) return;
      pending.value = true;
      try {
        notes.value = await apiFetch<StickyNote[]>("/api/notes");
        loaded.value = true;
      } catch {
        push.error("Notlar yüklenemedi.");
      } finally {
        pending.value = false;
      }
    };
    void load();
    return { loading: computed(() => !notes.value.length && !loaded.value) };
  };

  // ── Helpers ───────────────────────────────────────────────────────────────
  const persist = (note: StickyNote) => {
    if (note.id.startsWith("temp:")) return;
    if (!notes.value.find((n) => n.id === note.id)) return;
    apiFetch(`/api/notes/${note.id}`, {
      method: "PATCH",
      body: { body: note.body, color: note.color },
    }).catch(() => push.error("Not kaydedilemedi."));
  };

  const queue = (note: StickyNote) => {
    clearTimeout(timers.get(note.id));
    timers.set(
      note.id,
      setTimeout(() => {
        timers.delete(note.id);
        persist(note);
      }, 250),
    );
  };

  const flush = (note: StickyNote) => {
    const t = timers.get(note.id);
    if (!t) return;
    clearTimeout(t);
    timers.delete(note.id);
    persist(note);
  };

  // ── Mutations ─────────────────────────────────────────────────────────────
  const create = async (body: string, color: string): Promise<boolean> => {
    const text = body.trim();
    if (!text) return false;

    const tempId = `temp:${crypto.randomUUID()}`;
    notes.value.unshift({ id: tempId, key: tempId, body: text, color, updated_at: new Date().toISOString() });

    try {
      const created = await apiFetch<StickyNote>("/api/notes", { method: "POST", body: { body: text, color } });
      const current = notes.value.find((n) => n.id === tempId);

      if (!current) {
        // User removed the temp note while POST was in-flight; clean up server-side
        apiFetch(`/api/notes/${created.id}`, { method: "DELETE" }).catch(() => {});
        return true;
      }

      // Preserve any local edits made while POST was in-flight
      const localBody = current.body;
      const localColor = current.color;
      Object.assign(current, created, { key: tempId });

      if (localBody !== text || localColor !== color) {
        current.body = localBody;
        current.color = localColor;
        clearTimeout(timers.get(tempId));
        timers.delete(tempId);
        persist(current);
      }
      return true;
    } catch {
      if (notes.value.some((n) => n.id === tempId)) {
        notes.value = notes.value.filter((n) => n.id !== tempId);
        push.error("Yeni not oluşturulamadı.");
      }
      return false;
    }
  };

  const update = (note: StickyNote, body: string) => {
    note.body = body;
    note.updated_at = new Date().toISOString();
    queue(note);
  };

  const setColor = (note: StickyNote, color: string) => {
    if (note.color === color) return;
    note.color = color;
    note.updated_at = new Date().toISOString();
    clearTimeout(timers.get(note.id));
    timers.delete(note.id);
    persist(note);
  };

  const remove = (noteId: string) => {
    clearTimeout(timers.get(noteId));
    timers.delete(noteId);
    const index = notes.value.findIndex((n) => n.id === noteId);
    if (index < 0) return;
    const [removed] = notes.value.splice(index, 1);
    if (noteId.startsWith("temp:")) return;
    apiFetch(`/api/notes/${noteId}`, { method: "DELETE" }).catch(() => {
      notes.value.splice(index, 0, removed!);
      push.error("Not silinemedi.");
    });
  };

  return { notes, useList, create, update, flush, setColor, remove };
};
