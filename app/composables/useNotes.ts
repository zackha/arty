import { toast } from "vue-sonner";

type StickyNote = {
  id: string;
  key?: string;
  body: string;
  color: string;
  updated_at: string;
};

export const useNotes = () => {
  const creating = useState("notes:creating", () => false);
  const saveTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const snapshots = new Map<string, StickyNote>();
  const requestIds = new Map<string, number>();

  const { data: notes, pending } = useFetch<StickyNote[]>("/api/notes", {
    key: "notes:list:fetch",
    default: () => [],
    deep: true,
    onResponseError() {
      notes.value = [];
      toast.error("Notlar yuklenemedi.");
    },
  });

  const saveNote = (note: StickyNote) => {
    if (note.id.startsWith("temp:")) return;

    const requestId = (requestIds.get(note.id) ?? 0) + 1;
    requestIds.set(note.id, requestId);

    $fetch<StickyNote>(`/api/notes/${note.id}`, {
      method: "PATCH",
      body: { body: note.body, color: note.color },
    })
      .then((updated) => {
        if (requestIds.get(updated.id) !== requestId) return;

        const current = notes.value.find((item) => item.id === updated.id);
        if (current) Object.assign(current, updated);

        snapshots.delete(updated.id);
      })
      .catch(() => {
        if (requestIds.get(note.id) !== requestId) return;

        const current = notes.value.find((item) => item.id === note.id);
        const snapshot = snapshots.get(note.id);

        if (current && snapshot) Object.assign(current, snapshot);

        snapshots.delete(note.id);
        toast.error("Not kaydedilemedi.");
      });
  };

  const createNote = (body: string, color: string) => {
    const trimmedBody = body.trim();
    if (!trimmedBody || creating.value) return;

    const tempId = `temp:${crypto.randomUUID()}`;
    const optimisticNote: StickyNote = {
      id: tempId,
      key: tempId,
      body: trimmedBody,
      color,
      updated_at: new Date().toISOString(),
    };

    notes.value = [optimisticNote, ...notes.value];
    creating.value = true;

    $fetch<StickyNote>("/api/notes", {
      method: "POST",
      body: { body: trimmedBody, color },
    })
      .then((note) => {
        const current = notes.value.find((item) => item.id === tempId);
        if (!current) return;

        const latestBody = current.body;
        const latestColor = current.color;

        Object.assign(current, note);

        if (latestBody !== note.body || latestColor !== note.color) {
          snapshots.set(note.id, { ...note });
          current.body = latestBody;
          current.color = latestColor;
          current.updated_at = new Date().toISOString();
          saveNote(current);
        }
      })
      .catch(() => {
        notes.value = notes.value.filter((item) => item.id !== tempId);
        toast.error("Yeni not olusturulamadi.");
      })
      .finally(() => {
        creating.value = false;
      });
  };

  const updateNote = (note: StickyNote, body: string) => {
    if (!note.id.startsWith("temp:") && !snapshots.has(note.id)) snapshots.set(note.id, { ...note });

    note.body = body;
    note.updated_at = new Date().toISOString();

    if (note.id.startsWith("temp:")) return;

    const timer = saveTimers.get(note.id);
    if (timer) clearTimeout(timer);

    saveTimers.set(
      note.id,
      setTimeout(() => {
        saveTimers.delete(note.id);
        saveNote(note);
      }, 250),
    );
  };

  const flushNote = (note: StickyNote) => {
    if (note.id.startsWith("temp:") || !snapshots.has(note.id)) return;

    const timer = saveTimers.get(note.id);
    if (timer) {
      clearTimeout(timer);
      saveTimers.delete(note.id);
    }

    saveNote(note);
  };

  const setNoteColor = (note: StickyNote, color: string) => {
    if (note.color === color) return;

    if (!note.id.startsWith("temp:") && !snapshots.has(note.id)) snapshots.set(note.id, { ...note });

    note.color = color;
    note.updated_at = new Date().toISOString();

    const timer = saveTimers.get(note.id);
    if (timer) {
      clearTimeout(timer);
      saveTimers.delete(note.id);
    }

    saveNote(note);
  };

  const removeNote = (noteId: string) => {
    const timer = saveTimers.get(noteId);
    if (timer) {
      clearTimeout(timer);
      saveTimers.delete(noteId);
    }

    const index = notes.value.findIndex((item) => item.id === noteId);
    if (index < 0) return;

    const removedNote = notes.value[index];
    if (!removedNote) return;

    notes.value.splice(index, 1);

    snapshots.delete(noteId);
    requestIds.delete(noteId);

    if (noteId.startsWith("temp:")) return;

    $fetch(`/api/notes/${noteId}`, { method: "DELETE" }).catch(() => {
      notes.value.splice(index, 0, removedNote);
      toast.error("Not silinemedi.");
    });
  };

  return { notes, creating, pending, createNote, updateNote, flushNote, setNoteColor, removeNote };
};
