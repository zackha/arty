<script setup lang="ts">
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
const assignee = ref("");
const reassignNote = ref("");

watch(ticket, (t) => (assignee.value = t?.assigned_to ?? ""), { immediate: true });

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
const setAssignee = () => patch({ assignedTo: assignee.value, note: reassignNote.value || undefined });
</script>

<template>
  <main>
    <Transition name="page" mode="out-in">
      <div v-if="!ticket">Yükleniyor...</div>
      <div v-else class="p-3 space-y-6">
        <div class="flex items-center space-x-3">
          <div>{{ ticket.status === "closed" ? "🟣" : "🟢" }}</div>
          <span class="font-bold text-sm">{{ ticket.title }}</span>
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
          <div v-for="item in ticket.timeline" :key="item.id">
            <div v-if="item.id !== ticket.timeline?.[ticket.timeline.length]?.id" class="w-px h-4 border-r border-black/30 border-dotted pl-16"></div>
            <!-- Comment  -->
            <div v-if="item.type === `comment`" class="flex space-x-3">
              <UAvatar :src="ticket.user_map?.[item.actor_id]?.avatar_path" size="xs" class="mt-1" />
              <div class="border flex-1 border-dotted border-black/30 rounded">
                <div class="bg-black/5 px-3 py-2 border-b border-black/30 border-dotted">
                  {{ ticket.user_map?.[item.actor_id]?.first_name }} {{ ticket.user_map?.[item.actor_id]?.last_name }}
                  <span class="text-black/40"><NuxtTime locale="tr-TR" :datetime="item.created_at" relative /></span>
                </div>
                <div class="whitespace-pre-wrap p-3">{{ item.data.message }}</div>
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
          </div>
        </div>
        <!-- Add Comment -->
        <div class="flex space-x-3">
          <UAvatar :src="me.avatar_path" size="xs" class="mt-1" />
          <div class="flex-1 flex flex-col space-y-2 pt-2">
            <div class="">Yorum ekle</div>
            <textarea v-model="comment" rows="3" class="outline-none border p-2" />
            <div class="space-x-2 flex justify-end">
              <select v-model="assignee" class="bg-black/10 outline-none" @change="setAssignee">
                <option v-for="u in orgUsers" :key="u.auth_user_id" :value="u.auth_user_id">{{ u.first_name }} {{ u.last_name }}</option>
              </select>

              <select :value="ticket.status" @change="setStatus(($event.target as HTMLSelectElement).value)" class="bg-black/10 outline-none">
                <option value="open">Açık</option>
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
        <!--
      <header class="flex items-center justify-between">
        <div class="space-y-1">
          <div v-if="ticket" class="text-xs opacity-80">Priority: {{ labelPriority(ticket.priority) }} • Status: {{ labelStatus(ticket.status) }}</div>
          <div class="text-xs opacity-80">
            From: {{ ticket.created_by_user?.first_name }} {{ ticket.created_by_user?.last_name }} • To: {{ ticket.assigned_to_user?.first_name }}
            {{ ticket.assigned_to_user?.last_name }}
          </div>
        </div>

        <div class="flex gap-2">
          <NuxtLink to="/" class="px-3 py-2 border border-black">Back</NuxtLink>
          <button class="px-3 py-2 border border-black" @click="refresh()">Refresh</button>
        </div>
      </header>

      <div>
        <section class="border border-black p-4 space-y-2">
          <div class="font-medium wrap-break-word">{{ ticket.title }}</div>

          <div v-if="ticket.description" class="whitespace-pre-wrap">
            {{ ticket.description }}
          </div>

          <div v-if="ticket.attachment_path" class="">
            Attachment: <span class="font-mono">{{ ticket.attachment_path }}</span>
          </div>

          <div class="text-xs opacity-80">Created: {{ new Date(ticket.created_at).toLocaleString() }} • Updated: {{ new Date(ticket.updated_at).toLocaleString() }}</div>
        </section>

        <section class="border border-black p-4 space-y-3">
          <div class="font-medium">Actions</div>

          <div class="grid grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="text-xs">Status</label>
              <div class="flex flex-wrap gap-2">
                <select
                  class="px-3 py-2 border border-black bg-white"
                  :value="ticket.status"
                  @change="setStatus(($event.target as HTMLSelectElement).value)"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            </div>

            <div class="space-y-1">
              <label class="text-xs">Priority</label>
              <div class="flex flex-wrap gap-2">
                <select :value="ticket.priority" @change="setPriority(($event.target as HTMLSelectElement).value)" class="bg-black/10 outline-none">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
          </div>

          <div class="space-y-2">
            <label class="text-xs">Assignee</label>
            <select v-model="assignee" class="w-full border border-black p-2">
              <option v-for="u in orgUsers" :key="u.auth_user_id" :value="u.auth_user_id">{{ u.first_name }} {{ u.last_name }} ({{ u.role }})</option>
            </select>

            <input v-model="reassignNote" class="w-full border border-black p-2" maxlength="1000" placeholder="Note (optional) e.g. Görevi devral. Acil." />

            <button class="px-3 py-2 border border-black" @click="setAssignee">Update Assignee</button>
          </div>
        </section>

        <section class="border border-black p-4 space-y-3">
          <div class="font-medium">Timeline</div>

          <ul class="space-y-3">
            <li v-for="item in ticket.timeline" :key="item.id" class="border border-black p-3">
              <div class="text-xs opacity-80">
                {{ new Date(item.created_at).toLocaleString() }} • {{ item.type }} • {{ ticket.user_map?.[item.actor_id]?.first_name }}
                {{ ticket.user_map?.[item.actor_id]?.last_name }}
              </div>

              <div class="mt-1 whitespace-pre-wrap">
                {{ timelineText(item) }}
              </div>

              <div v-if="item.type === 'assignee_changed' && item.data?.note" class="mt-2 border border-black p-2">Note: {{ item.data.note }}</div>
            </li>
          </ul>
        </section>

        <section class="border border-black p-4 space-y-2">
          <div class="font-medium">Add Comment</div>
          <textarea v-model="comment" rows="3" maxlength="5000" class="w-full border border-black p-2" />
          <button class="px-3 py-2 border border-black" @click="addComment">Send</button>
        </section>
      </div>-->
      </div>
    </Transition>
  </main>
</template>
