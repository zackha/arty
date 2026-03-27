import { toast } from "vue-sonner";

type StickyNote = {
  id: string;
  body: string;
  color: string;
  updated_at: string;
};

export const useNotes = () => {
  const creating = useState("notes:creating", () => false);
  const saveTimers = new Map<string, ReturnType<typeof setTimeout>>();

  const { data: notes, pending } = useFetch<StickyNote[]>("/api/notes", {
    key: "notes:list:fetch",
    default: () => [],
    deep: true,
    onResponseError() {
      notes.value = [];
      toast.error("Notlar yuklenemedi.");
    },
  });

  const createNote = (body: string, color: string) => {
    if (!body.trim() || creating.value) return;
    creating.value = true;

    $fetch<StickyNote>("/api/notes", {
      method: "POST",
      body: { body, color },
    })
      .then((note) => {
        notes.value = [note, ...notes.value];
      })
      .catch(() => {
        toast.error("Yeni not olusturulamadi.");
      })
      .finally(() => {
        creating.value = false;
      });
  };

  const saveNote = (note: StickyNote) => {
    $fetch<StickyNote>(`/api/notes/${note.id}`, {
      method: "PATCH",
      body: { body: note.body, color: note.color },
    })
      .then((updated) => {
        const index = notes.value.findIndex((item) => item.id === updated.id);
        if (index >= 0) notes.value[index] = updated;
      })
      .catch(() => {
        toast.error("Not kaydedilemedi.");
      });
  };

  const updateNote = (note: StickyNote, body: string) => {
    note.body = body;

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
    const timer = saveTimers.get(note.id);
    if (timer) {
      clearTimeout(timer);
      saveTimers.delete(note.id);
    }

    saveNote(note);
  };

  const removeNote = (noteId: string) => {
    $fetch(`/api/notes/${noteId}`, { method: "DELETE" })
      .then(() => {
        notes.value = notes.value.filter((item) => item.id !== noteId);
      })
      .catch(() => {
        toast.error("Not silinemedi.");
      });
  };

  return { notes, creating, pending, createNote, saveNote, updateNote, flushNote, removeNote };
};
