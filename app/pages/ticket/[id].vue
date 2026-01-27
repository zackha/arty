<script setup lang="ts">
const supabase = useSupabaseClient();
const router = useRouter();
const route = useRoute();
const id = computed(() => String(route.params.id));
const url = computed(() => `/api/tickets/${id.value}`);

const { data, refresh } = useLazyFetch<{ ticket: any }>(() => url.value);
const ticket = computed(() => data.value?.ticket ?? null);

const { data: orgData } = useLazyFetch<any>("/api/org");
const orgUsers = computed(() => orgData.value?.users ?? []);

const { data: meData } = useLazyFetch("/api/me", { default: () => null });
const me = computed(() => meData.value);

const comment = ref("");

const P: Record<string, string> = { low: "Düşük", medium: "Normal", high: "Yüksek", urgent: "Acil" };
const S: Record<string, string> = { open: "Açık", in_progress: "İşlemde", resolved: "Çözüldü", closed: "Kapalı" };

const labelPriority = (v: string) => P[v] ?? v;
const labelStatus = (v: string) => S[v] ?? v;

const goBack = () => {
  if (window.history.length > 1) {
    router.back();
    return;
  }

  navigateTo("/");
};

const patch = async (body: any) => {
  await $fetch(url.value, { method: "PATCH", body });
  await refresh();
};

const addComment = async () => {
  if (commentUploading.value) return;
  commentUploading.value = true;

  try {
    // 1) önce comment oluştur
    const res = await $fetch<{ ok: boolean; commentId: string }>(`${url.value}/comment`, {
      method: "POST",
      body: { body: comment.value, attachments: [] }, // attachments artık burada değil
    });

    // 2) commentId ile upload
    const uploaded: NewAttachment[] = [];
    for (const f of commentFiles.value) {
      if (f.size > 1048576) throw new Error(`1MB üstü dosya: ${f.name}`);
      const safeName = f.name.replace(/[^\w.\-() ]+/g, "_");
      const path = `tickets/${id.value}/comments/${res.commentId}/${crypto.randomUUID()}-${safeName}`;

      const { error } = await supabase.storage.from("ticket-attachments").upload(path, f, {
        upsert: false,
        contentType: f.type || undefined,
      });
      if (error) throw new Error(error.message);

      uploaded.push({ path, name: f.name, size: f.size, mime: f.type || undefined });
    }

    // 3) DB’ye bağla
    if (uploaded.length) {
      await $fetch(`${url.value}/comment/${res.commentId}/attachments`, {
        method: "POST",
        body: { attachments: uploaded },
      });
    }

    comment.value = "";
    clearCommentSelection();
    await refresh();
  } finally {
    commentUploading.value = false;
  }
};

const setStatus = (status: string) => patch({ status });
const setPriority = (priority: string) => patch({ priority });
const setAssignee = (assignedTo: string) => patch({ assignedTo });

const editingId = ref<string | null>(null);
const editingBody = ref("");

const startEdit = (commentId: string, current: string) => {
  editingId.value = commentId;
  editingBody.value = current ?? "";
};

const cancelEdit = () => {
  editingId.value = null;
  editingBody.value = "";
};

const saveEdit = async (commentId: string) => {
  await $fetch(`${url.value}/comment/${commentId}`, {
    method: "PATCH",
    body: { body: editingBody.value },
  });
  cancelEdit();
  await refresh();
};

const deleteComment = async (id: string) => {
  if (!confirm("Yorumu silmek istiyor musun?")) return;
  await $fetch(`${url.value}/comment/${id}`, { method: "DELETE" });
  await refresh();
};

const editTitle = ref("");
const editDescription = ref("");

const isEditingDescription = ref(false);
const isTitleFocused = ref(false);

watchEffect(() => {
  if (!ticket.value) return;
  if (!isTitleFocused.value) editTitle.value = ticket.value.title ?? "";
  editDescription.value = ticket.value.description ?? "";
});

let titleSaveTimer: ReturnType<typeof setTimeout> | null = null;

const saveTitleNow = async () => {
  if (!ticket.value) return;
  const value = editTitle.value.trim();
  if (!value) {
    editTitle.value = ticket.value.title ?? "";
    return;
  }
  if (value === (ticket.value.title ?? "")) return;

  await $fetch(url.value, { method: "PATCH", body: { title: value } });
  if (data.value?.ticket) data.value.ticket.title = value;
};

const queueTitleSave = () => {
  if (!ticket.value) return;
  if (titleSaveTimer) clearTimeout(titleSaveTimer);
  titleSaveTimer = setTimeout(saveTitleNow, 250);
};

const startEditDescription = () => {
  if (!ticket.value) return;
  editDescription.value = ticket.value.description ?? "";
  isEditingDescription.value = true;
};

const cancelEditDescription = () => {
  isEditingDescription.value = false;
  editDescription.value = ticket.value?.description ?? "";
};

const saveDescription = async () => {
  await patch({ description: editDescription.value });
  isEditingDescription.value = false;
};

const deleteTicket = async () => {
  if (!confirm("Talebi silmek istiyor musun?")) return;
  await $fetch(url.value, { method: "DELETE" });
  await navigateTo("/");
};

const avatarUrl = (p?: string | null) => {
  if (!p) return "";
  return supabase.storage.from("user-avatars").getPublicUrl(p).data.publicUrl;
};

type NewAttachment = { path: string; name: string; size: number; mime?: string };

const newFiles = ref<File[]>([]);
const uploading = ref(false);

const onNewFiles = (e: Event) => {
  const input = e.target as HTMLInputElement;
  const picked = Array.from(input.files ?? []);

  // aynı dosyayı tekrar seçerse diye basit dedupe (name+size)
  const key = (f: File) => `${f.name}::${f.size}`;
  const existing = new Set(newFiles.value.map(key));

  for (const f of picked) {
    if (!existing.has(key(f))) newFiles.value.push(f);
  }

  // aynı dosyayı tekrar seçebilmek için
  input.value = "";
};

const removeSelectedFile = (idx: number) => {
  newFiles.value.splice(idx, 1);
};

const clearSelected = () => {
  newFiles.value = [];
};

const downloadUrl = (path: string) => supabase.storage.from("ticket-attachments").getPublicUrl(path).data.publicUrl;

const uploadNewFiles = async (): Promise<NewAttachment[]> => {
  if (!newFiles.value.length) return [];

  // 1MB limit
  for (const f of newFiles.value) {
    if (f.size > 1048576) throw new Error(`1MB üstü dosya: ${f.name}`);
  }

  const out: NewAttachment[] = [];

  for (const f of newFiles.value) {
    const safeName = f.name.replace(/[^\w.\-() ]+/g, "_");
    const path = `tickets/${id.value}/${crypto.randomUUID()}-${safeName}`;

    const { error } = await supabase.storage.from("ticket-attachments").upload(path, f, {
      upsert: false,
      contentType: f.type || undefined,
    });

    if (error) throw new Error(error.message);

    out.push({ path, name: f.name, size: f.size, mime: f.type || undefined });
  }

  return out;
};

const addAttachments = async () => {
  if (uploading.value) return;
  uploading.value = true;

  try {
    const attachments = await uploadNewFiles();
    if (!attachments.length) return;

    await $fetch(`${url.value}/attachments`, {
      method: "POST",
      body: { attachments },
    });

    clearSelected();
    await refresh();
  } finally {
    uploading.value = false;
  }
};

const removeAttachment = async (attachmentId: string) => {
  if (!confirm("Dosyayı silmek istiyor musun?")) return;
  await $fetch(`${url.value}/attachments/${attachmentId}`, { method: "DELETE" });
  await refresh();
};

const commentFiles = ref<File[]>([]);
const commentUploading = ref(false);

const onCommentFiles = (e: Event) => {
  const input = e.target as HTMLInputElement;
  const picked = Array.from(input.files ?? []);

  // basit dedupe (name+size)
  const key = (f: File) => `${f.name}::${f.size}`;
  const existing = new Set(commentFiles.value.map(key));
  for (const f of picked) if (!existing.has(key(f))) commentFiles.value.push(f);

  input.value = "";
};

const removeSelectedCommentFile = (idx: number) => {
  commentFiles.value.splice(idx, 1);
};

const clearCommentSelection = () => {
  commentFiles.value = [];
};

const deleteCommentAttachment = async (attachmentId: string, commentId: string) => {
  if (!confirm("Dosyayı silmek istiyor musun?")) return;
  await $fetch(`${url.value}/comment/${commentId}/${attachmentId}`, { method: "DELETE" });
  await refresh();
};
</script>

<template>
  <section class="flex overflow-auto">
    <Transition name="page" mode="out-in">
      <div v-if="!ticket" class="flex gap-3 max-w-4xl mx-auto">Yükleniyor...</div>
      <div v-else class="space-y-5 max-w-4xl mx-auto">
        <!-- Header -->
        <div class="flex space-x-3">
          <div class="bg-black/5 my-1 inline-flex transition items-center hover:bg-black/10 justify-center rounded-full size-6 cursor-pointer" @click="goBack">
            <UIcon name="i-akar-icons-arrow-left" class="size-3.5 text-black" />
          </div>
          <div class="flex-1">
            <div class="flex gap-2">
              <UInput
                v-model="editTitle"
                variant="none"
                size="lg"
                class="bg-transparent outline-none flex-1 font-semibold tracking-tight"
                @update:model-value="queueTitleSave"
                @focus="isTitleFocused = true"
                @blur="
                  isTitleFocused = false;
                  saveTitleNow();
                "
              />
            </div>
            <div
              class="inline-flex items-center gap-2 px-3.5 text-black/60"
              :class="
                ticket.status === 'closed'
                  ? 'text-purple-700'
                  : ticket.status === 'resolved'
                    ? 'text-emerald-700'
                    : ticket.status === 'in_progress'
                      ? 'text-amber-700'
                      : 'text-emerald-700'
              "
            >
              <span
                class="size-1.5 rounded-full"
                :class="
                  ticket.status === 'closed'
                    ? 'bg-purple-600'
                    : ticket.status === 'resolved'
                      ? 'bg-emerald-600'
                      : ticket.status === 'in_progress'
                        ? 'bg-amber-600'
                        : 'bg-emerald-600'
                "
              ></span>
              <span class="uppercase tracking-wide">{{ labelStatus(ticket.status) }}</span>
            </div>
          </div>
        </div>
        <!-- Content -->
        <div class="flex space-x-9">
          <div class="w-3/5 space-y-6">
            <div>
              <!-- Comment -->
              <div class="flex space-x-3">
                <UAvatar :src="avatarUrl(ticket.created_by_user?.avatar_path)" size="xs" class="mt-1" />
                <div class="flex-1 bg-white rounded-lg shadow overflow-auto">
                  <div class="bg-black/5 px-3 py-2 flex border-b border-black/10 items-center justify-between gap-2">
                    <div class="space-x-2">
                      <span>{{ ticket.created_by_user?.first_name }} {{ ticket.created_by_user?.last_name }}</span>
                      <span class="text-black/40"><NuxtTime locale="tr-TR" :datetime="ticket.created_at" relative /></span>
                    </div>
                    <button v-if="!isEditingDescription" class="underline items-end" @click="startEditDescription">Düzenle</button>
                  </div>
                  <div class="p-3 space-y-2">
                    <template v-if="isEditingDescription">
                      <textarea v-model="editDescription" rows="5" class="w-full outline-none border p-2 bg-transparent" />
                      <div class="flex justify-end gap-2">
                        <button class="underline" @click="cancelEditDescription">İptal</button>
                        <button class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500" @click="saveDescription">Kaydet</button>
                      </div>
                    </template>

                    <template v-else>
                      <div class="whitespace-pre-wrap">{{ ticket.description }}</div>
                    </template>
                  </div>
                </div>
              </div>
              <div v-for="(item, i) in ticket.timeline" :key="item.id">
                <div v-if="i !== ticket.timeline.length" class="w-px h-4 border-r border-black/30 border-dotted pl-16"></div>
                <!-- Timeline  -->
                <div v-if="item.type === `comment`" class="flex space-x-3">
                  <UAvatar :src="avatarUrl(ticket.user_map?.[item.actor_id]?.avatar_path)" size="xs" class="mt-1" />

                  <div class="border flex-1 border-dotted border-black/30 rounded">
                    <div class="bg-black/5 px-3 py-2 border-b border-black/30 border-dotted flex items-center justify-between gap-2">
                      <div class="space-x-2">
                        <span>{{ ticket.user_map?.[item.actor_id]?.first_name }} {{ ticket.user_map?.[item.actor_id]?.last_name }}</span>
                        <span class="text-black/40"><NuxtTime locale="tr-TR" :datetime="item.created_at" relative /></span>
                      </div>

                      <div class="flex items-center gap-2">
                        <button class="underline" @click="startEdit(item.data.commentId, item.data.message)">Düzenle</button>
                        <button class="underline" @click="deleteComment(item.data.commentId)">Sil</button>
                      </div>
                    </div>

                    <div v-if="editingId === item.data.commentId" class="p-3 space-y-2">
                      <textarea v-model="editingBody" rows="3" class="outline-none border p-2 w-full" />
                      <div class="flex justify-end gap-2">
                        <button class="underline" @click="cancelEdit">İptal</button>
                        <button class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500" @click="saveEdit(item.data.commentId)">Kaydet</button>
                      </div>
                    </div>

                    <div v-else class="whitespace-pre-wrap p-3">
                      {{ item.data.message }}

                      <!-- yorum dosyaları -->
                      <div v-if="ticket.comment_attachments?.[item.data.commentId]?.length" class="mt-3 space-y-2">
                        <div v-for="f in ticket.comment_attachments[item.data.commentId]" :key="f.id" class="flex items-center justify-between gap-2">
                          <a class="underline flex-1" :href="downloadUrl(f.path)" target="_blank" rel="noreferrer"> {{ f.name }} ({{ Math.ceil(f.size / 1024) }} KB) </a>
                          <button class="underline" @click="deleteCommentAttachment(f.id, item.data.commentId)">Sil</button>
                        </div>
                      </div>

                      <div v-if="ticket.comments_meta?.[item.data.commentId]?.updated_at" class="text-black/40 mt-1">(düzenlendi)</div>
                    </div>
                  </div>
                </div>

                <!-- Timeline  -->
                <div
                  v-if="item.type === `status_changed`"
                  class="ml-9 p-3 rounded border border-dotted"
                  :class="item.data?.to === 'closed' ? 'bg-purple-600/10 border-purple-600/30' : item.data?.to === 'open' ? 'bg-green-600/10 border-green-600/30' : 'bg-black/5'"
                >
                  <span class="font-bold"> {{ ticket.user_map?.[item.actor_id]?.first_name }} {{ ticket.user_map?.[item.actor_id]?.last_name }} </span>
                  talep durumunu
                  <strong>{{ labelStatus(item.data.to) }}</strong>
                  olarak güncelledi.
                  <NuxtTime locale="tr-TR" class="text-black/40" :datetime="item.created_at" relative />
                </div>
                <!-- Assignee -->
                <div v-if="item.type === `assignee_changed`" class="ml-9 p-3 rounded border border-dotted border-black/30">
                  <span class="font-bold"> {{ ticket.user_map?.[item.actor_id]?.first_name }} {{ ticket.user_map?.[item.actor_id]?.last_name }} </span>
                  talep takipçisini <strong>{{ ticket.user_map?.[item.data.to]?.first_name }} {{ ticket.user_map?.[item.data.to]?.last_name }}</strong> olarak güncelledi.
                  <NuxtTime locale="tr-TR" class="text-black/40" :datetime="item.created_at" relative />
                </div>
                <!-- Priority -->
                <div v-if="item.type === `priority_changed`" class="ml-9 p-3 rounded border border-dotted border-black/30">
                  <span class="font-bold"> {{ ticket.user_map?.[item.actor_id]?.first_name }} {{ ticket.user_map?.[item.actor_id]?.last_name }} </span>
                  talep önceliğini
                  <strong>{{ labelPriority(item.data.to) }}</strong>
                  olarak güncelledi.
                  <NuxtTime locale="tr-TR" class="text-black/40" :datetime="item.created_at" relative />
                </div>
                <!-- Comment Updated -->
                <div v-if="item.type === `comment_updated`" class="ml-9 p-3 rounded border border-dotted border-black/30">
                  <span class="font-bold"> {{ ticket.user_map?.[item.actor_id]?.first_name }} {{ ticket.user_map?.[item.actor_id]?.last_name }} </span>
                  yorumu güncelledi.
                  <NuxtTime locale="tr-TR" class="text-black/40" :datetime="item.data.updatedAt" relative />
                </div>
              </div>
            </div>
            <!-- Add Comment -->
            <div class="flex space-x-3">
              <UAvatar :src="avatarUrl(me?.avatar_path)" size="xs" class="mt-1" />
              <div class="flex-1 flex flex-col space-y-2 pt-2">
                <div class="">Yorum ekle</div>

                <textarea v-model="comment" rows="3" class="outline-none border p-2" />

                <!-- Seçilen yorum dosyaları -->
                <div v-if="commentFiles.length" class="text-black/60 space-y-2">
                  <div class="text-black/50">Seçilen dosyalar</div>

                  <div v-for="(f, i) in commentFiles" :key="`${f.name}-${f.size}-${i}`" class="flex items-center justify-between gap-2">
                    <div class="flex-1">
                      {{ f.name }} ({{ Math.ceil(f.size / 1024) }} KB)
                      <span v-if="f.size > 1048576" class="text-red-600"> - 1MB üstü</span>
                    </div>
                    <button class="underline" @click="removeSelectedCommentFile(i)">Kaldır</button>
                  </div>
                </div>

                <div class="space-x-2 flex justify-end items-center">
                  <label class="underline cursor-pointer">
                    Dosya seç
                    <input type="file" multiple class="hidden" @change="onCommentFiles" />
                  </label>

                  <select :value="ticket.assigned_to" @change="setAssignee(($event.target as HTMLSelectElement).value)" class="bg-black/10 outline-none">
                    <option v-for="u in orgUsers" :key="u.auth_user_id" :value="u.auth_user_id">{{ u.first_name }} {{ u.last_name }}</option>
                  </select>

                  <select :value="ticket.status" @change="setStatus(($event.target as HTMLSelectElement).value)" class="bg-black/10 outline-none">
                    <option value="open">Açık</option>
                    <option value="in_progress">İşlemde</option>
                    <option value="resolved">Çözüldü</option>
                    <option value="closed">Kapalı</option>
                  </select>

                  <select :value="ticket.priority" @change="setPriority(($event.target as HTMLSelectElement).value)" class="bg-black/10 outline-none">
                    <option value="low">Düşük</option>
                    <option value="medium">Normal</option>
                    <option value="high">Yüksek</option>
                    <option value="urgent">Acil</option>
                  </select>

                  <button class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500" :disabled="commentUploading || commentFiles.some((f) => f.size > 1048576)" @click="addComment">
                    {{ commentUploading ? "Yükleniyor..." : "Send" }}
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div class="w-2/5 flex flex-col space-y-3 sticky -top-4 self-start">
            <div class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              <div class="text-black/50">Durum</div>
              <div>{{ labelStatus(ticket.status) }}</div>

              <div class="text-black/50">Departman</div>
              <div>Finans</div>

              <div class="text-black/50">Açan</div>
              <div>{{ ticket.created_by_user.first_name }} {{ ticket.created_by_user.last_name }}</div>

              <div class="text-black/50">Sorumlu</div>
              <div>{{ ticket.assigned_to_user.first_name }} {{ ticket.assigned_to_user.last_name }}</div>

              <div class="text-black/50">Öncelik</div>
              <div>{{ labelPriority(ticket.priority) }}</div>

              <div class="text-black/50">Takipçiler</div>
              <div>Recep Ay, Sefa Bulak</div>

              <div class="text-black/50">Etiketler</div>
              <div>fiyat, rakip, analiz, strateji</div>
            </div>
            <div class="border border-dotted border-black/30 rounded p-3 space-y-3">
              <div class="flex items-center justify-between">
                <div class="font-semibold">Ekler</div>

                <label class="underline cursor-pointer">
                  Dosya seç
                  <input type="file" multiple class="hidden" @change="onNewFiles" />
                </label>
              </div>

              <!-- Seçilen dosyalar (henüz yüklenmedi) -->
              <div v-if="newFiles.length" class="space-y-2">
                <div class="text-black/60">Seçilenler</div>

                <div v-for="(f, i) in newFiles" :key="`${f.name}-${f.size}-${i}`" class="flex items-center justify-between gap-2">
                  <div class="flex-1">
                    {{ f.name }} ({{ Math.ceil(f.size / 1024) }} KB)
                    <span v-if="f.size > 1048576" class="text-red-600"> - 1MB üstü</span>
                  </div>

                  <button class="underline" @click="removeSelectedFile(i)">Kaldır</button>
                </div>

                <div class="flex items-center justify-end gap-3 pt-1">
                  <button class="underline" @click="clearSelected">Temizle</button>
                  <button class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500" :disabled="uploading || newFiles.some((f) => f.size > 1048576)" @click="addAttachments">
                    {{ uploading ? "Yükleniyor..." : "Yükle" }}
                  </button>
                </div>
              </div>

              <!-- Yüklenmiş dosyalar -->
              <div v-if="ticket?.attachments?.length" class="space-y-2">
                <div class="text-black/60">Yüklenenler</div>

                <div v-for="f in ticket.attachments" :key="f.id" class="flex items-center justify-between gap-2">
                  <a class="underline flex-1" :href="downloadUrl(f.path)" target="_blank" rel="noreferrer"> {{ f.name }} ({{ Math.ceil(f.size / 1024) }} KB) </a>

                  <button class="underline" @click="removeAttachment(f.id)">Sil</button>
                </div>
              </div>

              <div v-if="!newFiles.length && !ticket?.attachments?.length" class="text-black/50">Ek yok</div>
            </div>

            <UAvatarGroup v-if="ticket?.ticket_seen_by?.length">
              <UTooltip v-for="x in ticket.ticket_seen_by" :key="x.user.auth_user_id">
                <template #content>
                  <strong>{{ x.user.first_name }} {{ x.user.last_name }}</strong>
                  - son görüntülenme:
                  <NuxtTime locale="tr-TR" :datetime="x.seen_at" relative />
                </template>
                <UAvatar :src="avatarUrl(x.user.avatar_path)" :alt="`${x.user.first_name} ${x.user.last_name}`" size="xs" />
              </UTooltip>
            </UAvatarGroup>
            <div class="border-t border-black/10 py-3">
              <div class="inline-flex text-red-600 hover:underline cursor-pointer space-x-2" @click="deleteTicket">
                <UIcon name="i-akar-icons-trash-can" class="size-3 text-red-600" />
                <span>Talebi Sil</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </section>
</template>
