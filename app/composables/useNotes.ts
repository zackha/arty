import { push } from "notivue";

export const NOTE_COLORS = ["#d6d6d8", "#fed5d7", "#fdd4e3", "#ffe3cd", "#c3f0de", "#c6eff9", "#c8dafb", "#e2d8fd"];
export const randomColor = () => NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)]!;

export const useNotes = () => {
  const notes = useState<StickyNote[]>("notes", () => []);
  const creating = useState("notes:creating", () => false);

  const { status, refresh } = useAsyncData("notes", async () => {
    notes.value = await $fetch<StickyNote[]>("/api/notes");
  });

  const saveNote = async (note: StickyNote) => {
    try {
      const updated = await $fetch<StickyNote>(`/api/notes/${note.id}`, {
        method: "PATCH",
        body: { body: note.body, color: note.color },
      });
      Object.assign(notes.value.find((n) => n.id === updated.id)!, updated);
    } catch {
      push.error("Not kaydedilemedi.");
    }
  };

  let saveTimer: ReturnType<typeof setTimeout>;

  const createNote = async (body: string, color: string) => {
    const trimmed = body.trim();
    if (!trimmed || creating.value) return;

    const tempId = `temp:${crypto.randomUUID()}`;
    notes.value.unshift({ id: tempId, key: tempId, body: trimmed, color, updated_at: new Date().toISOString() });
    creating.value = true;

    try {
      const created = await $fetch<StickyNote>("/api/notes", { method: "POST", body: { body: trimmed, color } });
      const temp = notes.value.find((n) => n.id === tempId);
      if (temp) Object.assign(temp, created);
    } catch {
      notes.value = notes.value.filter((n) => n.id !== tempId);
      push.error("Yeni not oluşturulamadı.");
    } finally {
      creating.value = false;
    }
  };

  const updateNote = (note: StickyNote, body: string) => {
    note.body = body;
    note.updated_at = new Date().toISOString();
    if (note.id.startsWith("temp:")) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => saveNote(note), 250);
  };

  const flushNote = async (note: StickyNote) => {
    if (note.id.startsWith("temp:")) return;
    clearTimeout(saveTimer);
    await saveNote(note);
  };

  const setNoteColor = async (note: StickyNote, color: string) => {
    if (note.color === color) return;
    note.color = color;
    note.updated_at = new Date().toISOString();
    clearTimeout(saveTimer);
    await saveNote(note);
  };

  const removeNote = async (noteId: string) => {
    const index = notes.value.findIndex((n) => n.id === noteId);
    if (index < 0) return;
    const [removed] = notes.value.splice(index, 1);
    if (noteId.startsWith("temp:")) return;
    try {
      await $fetch(`/api/notes/${noteId}`, { method: "DELETE" });
    } catch {
      notes.value.splice(index, 0, removed!);
      push.error("Not silinemedi.");
    }
  };

  return {
    notes,
    creating,
    pending: computed(() => status.value === "pending"),
    refresh,
    createNote,
    updateNote,
    flushNote,
    setNoteColor,
    removeNote,
  };
};
