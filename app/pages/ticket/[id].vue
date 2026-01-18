<script setup lang="ts">
const route = useRoute();
const id = computed(() => String(route.params.id));
const url = computed(() => `/api/tickets/${id.value}`);

const { data, refresh } = useLazyFetch<{ ticket: any }>(() => url.value);
const ticket = computed(() => data.value?.ticket ?? null);

const { data: orgData } = useLazyFetch<any>("/api/org");
const orgUsers = computed(() => orgData.value?.users ?? []);

const comment = ref("");
const assignee = ref("");
const reassignNote = ref("");

watch(ticket, (t) => (assignee.value = t?.assigned_to ?? ""), { immediate: true });

const P: Record<string, string> = { low: "Low", medium: "Medium", high: "High", urgent: "Urgent" };
const S: Record<string, string> = { open: "Open", in_progress: "In Progress", resolved: "Resolved", closed: "Closed" };

const labelPriority = (v: string) => P[v] ?? v;
const labelStatus = (v: string) => S[v] ?? v;

const timelineText = (i: any) => {
  const d = i?.data ?? {};
  switch (i?.type) {
    case "comment":
      return d.message || "(comment)";
    case "created":
      return "Ticket created";
    case "priority_changed":
      return `Priority: ${labelPriority(d.from)} → ${labelPriority(d.to)}`;
    case "status_changed":
      return `Status: ${labelStatus(d.from)} → ${labelStatus(d.to)}`;
    case "assignee_changed":
      return "Assignee changed";
    case "updated":
      return "Updated";
    default:
      return i?.type;
  }
};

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
    <div v-if="!ticket">Yükleniyor...</div>
    <div v-else class="p-4 max-w-3xl mx-auto space-y-4">
      <header class="flex items-center justify-between">
        <div class="space-y-1">
          <h1 class="font-semibold">Ticket</h1>
          <div v-if="ticket" class="text-xs opacity-80">Priority: {{ labelPriority(ticket.priority) }} • Status: {{ labelStatus(ticket.status) }}</div>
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

        <!-- Quick actions -->
        <section class="border border-black p-4 space-y-3">
          <div class="font-medium">Actions</div>

          <div class="grid grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="text-xs">Status</label>
              <div class="flex flex-wrap gap-2">
                <button class="px-3 py-2 border border-black" @click="setStatus('open')">Open</button>
                <button class="px-3 py-2 border border-black" @click="setStatus('in_progress')">In Progress</button>
                <button class="px-3 py-2 border border-black" @click="setStatus('resolved')">Resolved</button>
                <button class="px-3 py-2 border border-black" @click="setStatus('closed')">Closed</button>
              </div>
            </div>

            <div class="space-y-1">
              <label class="text-xs">Priority</label>
              <div class="flex flex-wrap gap-2">
                <button class="px-3 py-2 border border-black" @click="setPriority('low')">Low</button>
                <button class="px-3 py-2 border border-black" @click="setPriority('medium')">Medium</button>
                <button class="px-3 py-2 border border-black" @click="setPriority('high')">High</button>
                <button class="px-3 py-2 border border-black" @click="setPriority('urgent')">Urgent</button>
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

        <!-- Timeline -->
        <section class="border border-black p-4 space-y-3">
          <div class="font-medium">Timeline</div>

          <ul class="space-y-3">
            <li v-for="item in ticket.timeline" :key="item.id" class="border border-black p-3">
              <div class="text-xs opacity-80">{{ new Date(item.created_at).toLocaleString() }} • {{ item.type }} • {{ item.actor_id }}</div>

              <div class="mt-1 whitespace-pre-wrap">
                {{ timelineText(item) }}
              </div>

              <div v-if="item.type === 'assignee_changed' && item.data?.note" class="mt-2 border border-black p-2">Note: {{ item.data.note }}</div>
            </li>
          </ul>
        </section>

        <!-- Add comment -->
        <section class="border border-black p-4 space-y-2">
          <div class="font-medium">Add Comment</div>
          <textarea v-model="comment" rows="3" maxlength="5000" class="w-full border border-black p-2" />
          <button class="px-3 py-2 border border-black" @click="addComment">Send</button>
        </section>
      </div>
    </div>
  </main>
</template>
