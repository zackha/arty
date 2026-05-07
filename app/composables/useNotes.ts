export const NOTE_COLORS = ["#d6d6d8", "#fed5d7", "#fdd4e3", "#ffe3cd", "#c3f0de", "#c6eff9", "#c8dafb", "#e2d8fd"];

const timers = new Map<string, ReturnType<typeof setTimeout>>();

export const useNotes = () => {
  const apiFetch = useRequestFetch();
  const notes = useState<StickyNote[]>("notes", () => []);
  const loaded = useState("notes:loaded", () => false);

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const useList = () => {
    const pending = ref(false);
    const load = async () => {
      if (import.meta.server || pending.value || loaded.value) return;
      pending.value = true;
      try {
        notes.value = await apiFetch<StickyNote[]>("/api/notes");
        loaded.value = true;
      } finally {
        pending.value = false;
      }
    };
    void load();
    return { pending };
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

  // ── Mutations ─────────────────────────────────────────────────────────────
  const create = async (body: string, color: string) => {
    const text = body.trim();
    if (!text) return;

    const tempId = `temp:${crypto.randomUUID()}`;
    notes.value.unshift({ id: tempId, key: tempId, body: text, color, updated_at: new Date().toISOString() });

    try {
      const note = await apiFetch<StickyNote>("/api/notes", { method: "POST", body: { body: text, color } });
      const current = notes.value.find((n) => n.id === tempId);
      if (current) Object.assign(current, note, { key: tempId });
    } catch {
      notes.value = notes.value.filter((n) => n.id !== tempId);
      push.error("Yeni not oluşturulamadı.");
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

  return { notes, useList, create, update, persist, setColor, remove };
};
