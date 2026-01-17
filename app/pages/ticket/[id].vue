<script setup lang="ts">
const route = useRoute();
const id = computed(() => String(route.params.id));

type TicketTimelineItem = {
  id: string;
  created_at: string;
  type: string;
  actor_id: string | null;
  data?: Record<string, any> | null;
};

type Ticket = {
  title: string;
  description?: string | null;
  attachment_path?: string | null;
  created_at: string;
  updated_at: string;
  priority: "low" | "medium" | "high" | "urgent" | string;
  status: "open" | "in_progress" | "resolved" | "closed" | string;
  assigned_to?: string | null;
  timeline: TicketTimelineItem[];
};

type TicketResponse = { ticket: Ticket | null };

const { data, refresh } = useLazyFetch<TicketResponse>(() => `/api/tickets/${id.value}`);
const ticket = computed(() => data.value?.ticket ?? null);

const comment = ref("");

const { data: orgData } = useLazyFetch("/api/org");
const orgUsers = computed(() => orgData.value?.users ?? []);

const labelPriority = (p: string) => (({ low: "Low", medium: "Medium", high: "High", urgent: "Urgent" }) as any)[p] ?? p;

const labelStatus = (s: string) => (({ open: "Open", in_progress: "In Progress", resolved: "Resolved", closed: "Closed" }) as any)[s] ?? s;

const timelineText = (item: any) => {
  const d = item.data || {};
  if (item.type === "comment") return d.message || "(comment)";
  if (item.type === "created") return `Ticket created`;
  if (item.type === "priority_changed") return `Priority: ${labelPriority(d.from)} → ${labelPriority(d.to)}`;
  if (item.type === "assignee_changed") return `Assignee changed`;
  if (item.type === "status_changed") return `Status: ${labelStatus(d.from)} → ${labelStatus(d.to)}`;
  if (item.type === "updated") return `Updated`;
  return item.type;
};

const addComment = () => {
  $fetch(`/api/tickets/${id.value}/comment`, {
    method: "POST",
    body: { body: comment.value },
  });
};

const setStatus = (status: "open" | "in_progress" | "resolved" | "closed") => {
  $fetch(`/api/tickets/${id.value}`, { method: "PATCH", body: { status } });
};

const setPriority = (priority: "low" | "medium" | "high" | "urgent") => {
  $fetch(`/api/tickets/${id.value}`, { method: "PATCH", body: { priority } });
};

const assignee = ref("");
const reassignNote = ref("");

const setAssignee = () => {
  $fetch(`/api/tickets/${id.value}`, {
    method: "PATCH",
    body: { assignedTo: assignee.value, note: reassignNote.value || undefined },
  });
};
</script>

<template>
  <div>
    <div v-if="!ticket">Yükleniyor...</div>
    <main v-else class="p-4 max-w-3xl mx-auto space-y-4">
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

      <div v-if="!ticket" class="">Loading…</div>

      <template v-else>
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
      </template>
    </main>
  </div>
</template>
