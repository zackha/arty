<script setup lang="ts">
import type { BadgeProps } from "@nuxt/ui";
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

const patch = async (body: any) => {
  await $fetch(url.value, { method: "PATCH", body });
  await refresh();
};

const addComment = async () => {
  await $fetch(`${url.value}/comment`, { method: "POST", body: { body: comment.value } });
  comment.value = "";
  await refresh();
};

const setStatus = (status: string) => patch({ status });
const setPriority = (priority: string) => patch({ priority });
const setAssignee = (assignedTo: string) => patch({ assignedTo });
const PRIORITY_COLORS: Record<string, BadgeProps["color"]> = { low: "neutral", medium: "info", high: "warning", urgent: "error" };
const badgeColor = (p?: string): BadgeProps["color"] => PRIORITY_COLORS[(p ?? "").toLowerCase()] ?? "neutral";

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
</script>

<template>
  <main>
    <Transition name="page" mode="out-in">
      <div v-if="!ticket">Yükleniyor...</div>
      <div v-else class="p-3 space-y-6">
        <div class="flex items-center space-x-3">
          <div>{{ ticket.status === "closed" ? "🟣" : "🟢" }}</div>
          <span class="font-bold text-sm">{{ ticket.title }}</span>
          <UBadge class="font-bold rounded-full" :color="badgeColor(ticket.priority)" variant="subtle" size="sm">
            {{ labelPriority(ticket.priority) }}
          </UBadge>
        </div>
        <div>
          <!-- Timeline -->
          <div class="flex space-x-3">
            <UAvatar :src="ticket.created_by_user?.avatar_path" size="xs" class="mt-1" />
            <div class="border flex-1 border-dotted border-black/30 rounded">
              <div class="bg-black/5 px-3 py-2 border-b border-black/30 border-dotted">
                {{ ticket.created_by_user?.first_name }} {{ ticket.created_by_user?.last_name }}
                <span class="text-black/40"><NuxtTime locale="tr-TR" :datetime="ticket.created_at" relative /></span>
              </div>
              <div class="whitespace-pre-wrap p-3">{{ ticket.description }}</div>
            </div>
          </div>
          <div v-for="(item, i) in ticket.timeline" :key="item.id">
            <div v-if="i !== ticket.timeline.length" class="w-px h-4 border-r border-black/30 border-dotted pl-16"></div>
            <!-- Comment  -->
            <div v-if="item.type === `comment`" class="flex space-x-3">
              <UAvatar :src="ticket.user_map?.[item.actor_id]?.avatar_path" size="xs" class="mt-1" />

              <div class="border flex-1 border-dotted border-black/30 rounded">
                <div class="bg-black/5 px-3 py-2 border-b border-black/30 border-dotted flex items-center justify-between gap-2">
                  <div>
                    {{ ticket.user_map?.[item.actor_id]?.first_name }} {{ ticket.user_map?.[item.actor_id]?.last_name }}
                    <span class="text-black/40"><NuxtTime locale="tr-TR" :datetime="item.created_at" relative /></span>
                  </div>

                  <div class="flex items-center gap-2">
                    <button class="text-xs underline" @click="startEdit(item.data.commentId, item.data.message)">Düzenle</button>
                    <button class="text-xs underline" @click="deleteComment(item.data.commentId)">Sil</button>
                  </div>
                </div>

                <div v-if="editingId === item.data.commentId" class="p-3 space-y-2">
                  <textarea v-model="editingBody" rows="3" class="outline-none border p-2 w-full" />
                  <div class="flex justify-end gap-2">
                    <button class="text-xs underline" @click="cancelEdit">İptal</button>
                    <button class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500" @click="saveEdit(item.data.commentId)">Kaydet</button>
                  </div>
                </div>

                <div v-else class="whitespace-pre-wrap p-3">
                  {{ item.data.message }}

                  <div v-if="ticket.comments_meta?.[item.data.commentId]?.updated_at" class="text-xs text-black/40 mt-1">(düzenlendi)</div>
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
          <UAvatar :src="me?.avatar_path" size="xs" class="mt-1" />
          <div class="flex-1 flex flex-col space-y-2 pt-2">
            <div class="">Yorum ekle</div>
            <textarea v-model="comment" rows="3" class="outline-none border p-2" />
            <div class="space-x-2 flex justify-end">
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
              <button class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500" @click="addComment">Send</button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </main>
</template>
