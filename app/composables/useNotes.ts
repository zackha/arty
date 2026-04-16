const saveTimers = new Map<string, ReturnType<typeof setTimeout>>();

export const NOTE_COLORS = ["#d6d6d8", "#fed5d7", "#fdd4e3", "#ffe3cd", "#c3f0de", "#c6eff9", "#c8dafb", "#e2d8fd"];

const fetchHandler = async () => {
  const loaded = useState("notes:loaded", () => false);
  if (loaded.value) return;
  const notes = useState<StickyNote[]>("notes", () => []);
  notes.value = await $fetch<StickyNote[]>("/api/notes");
  loaded.value = true;
};

export const useNotes = () => {
  const notes = useState<StickyNote[]>("notes", () => []);

  const fetchNotes = () => useAsyncData("notes:fetch", fetchHandler);

  const saveNote = (note: StickyNote) => {
    if (note.id.startsWith("temp:")) return;
    $fetch(`/api/notes/${note.id}`, {
      method: "PATCH",
      body: { body: note.body, color: note.color },
    }).catch(() => push.error("Not kaydedilemedi."));
  };

  const createNote = async (body: string, color: string) => {
    const trimmedBody = body.trim();
    if (!trimmedBody) return;

    const tempId = `temp:${crypto.randomUUID()}`;
    notes.value.unshift({ id: tempId, key: tempId, body: trimmedBody, color, updated_at: new Date().toISOString() });

    try {
      const note = await $fetch<StickyNote>("/api/notes", { method: "POST", body: { body: trimmedBody, color } });
      const current = notes.value.find((n) => n.id === tempId);
      if (current) Object.assign(current, note, { key: tempId });
    } catch {
      notes.value = notes.value.filter((n) => n.id !== tempId);
      push.error("Yeni not oluşturulamadı.");
    }
  };

  const updateNote = (note: StickyNote, body: string) => {
    note.body = body;
    note.updated_at = new Date().toISOString();
    if (note.id.startsWith("temp:")) return;
    clearTimeout(saveTimers.get(note.id));
    saveTimers.set(
      note.id,
      setTimeout(() => {
        saveTimers.delete(note.id);
        saveNote(note);
      }, 250),
    );
  };

  const flushNote = (note: StickyNote) => {
    if (!saveTimers.has(note.id)) return;
    clearTimeout(saveTimers.get(note.id));
    saveTimers.delete(note.id);
    saveNote(note);
  };

  const setNoteColor = (note: StickyNote, color: string) => {
    if (note.color === color) return;
    note.color = color;
    note.updated_at = new Date().toISOString();
    clearTimeout(saveTimers.get(note.id));
    saveTimers.delete(note.id);
    saveNote(note);
  };

  const removeNote = (noteId: string) => {
    clearTimeout(saveTimers.get(noteId));
    saveTimers.delete(noteId);
    const index = notes.value.findIndex((n) => n.id === noteId);
    if (index < 0) return;
    const [removed] = notes.value.splice(index, 1);
    if (noteId.startsWith("temp:")) return;
    $fetch(`/api/notes/${noteId}`, { method: "DELETE" }).catch(() => {
      notes.value.splice(index, 0, removed!);
      push.error("Not silinemedi.");
    });
  };

  return { notes, fetchNotes, createNote, updateNote, flushNote, setNoteColor, removeNote };
};
