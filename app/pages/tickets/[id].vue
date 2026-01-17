<script setup lang="ts">
const user = useSupabaseUser();
watchEffect(() => {
  if (user.value === null) navigateTo("/");
});

const route = useRoute();
const id = computed(() => String(route.params.id));

const { data, pending, error, refresh } = await useFetch(() => `/api/tickets/${id.value}`);
const ticket = computed(() => data.value?.ticket);

const comment = ref("");
const commentSaving = ref(false);
const actionSaving = ref(false);
const serverError = ref("");

const { data: orgData } = await useFetch("/api/org");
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

const addComment = async () => {
  serverError.value = "";
  if (!comment.value.trim()) return;

  commentSaving.value = true;
  try {
    await $fetch(`/api/tickets/${id.value}/comment`, {
      method: "POST",
      body: { body: comment.value },
    });
    comment.value = "";
    await refresh();
  } catch (e: any) {
    serverError.value = e?.data?.statusMessage || e?.message || "Failed";
  } finally {
    commentSaving.value = false;
  }
};

// Quick actions
const setStatus = async (status: "open" | "in_progress" | "resolved" | "closed") => {
  serverError.value = "";
  actionSaving.value = true;
  try {
    await $fetch(`/api/tickets/${id.value}`, { method: "PATCH", body: { status } });
    await refresh();
  } catch (e: any) {
    serverError.value = e?.data?.statusMessage || e?.message || "Failed";
  } finally {
    actionSaving.value = false;
  }
};

const setPriority = async (priority: "low" | "medium" | "high" | "urgent") => {
  serverError.value = "";
  actionSaving.value = true;
  try {
    await $fetch(`/api/tickets/${id.value}`, { method: "PATCH", body: { priority } });
    await refresh();
  } catch (e: any) {
    serverError.value = e?.data?.statusMessage || e?.message || "Failed";
  } finally {
    actionSaving.value = false;
  }
};

const assignee = ref("");
watchEffect(() => {
  if (!assignee.value && ticket.value?.assigned_to) assignee.value = ticket.value.assigned_to;
});

const reassignNote = ref("");

const setAssignee = async () => {
  serverError.value = "";
  if (!assignee.value) return;

  actionSaving.value = true;
  try {
    await $fetch(`/api/tickets/${id.value}`, {
      method: "PATCH",
      body: { assignedTo: assignee.value, note: reassignNote.value || undefined },
    });
    reassignNote.value = "";
    await refresh();
  } catch (e: any) {
    serverError.value = e?.data?.statusMessage || e?.message || "Failed";
  } finally {
    actionSaving.value = false;
  }
};
</script>

<template>
  <main class="p-4 max-w-3xl mx-auto space-y-4">
    <header class="flex items-center justify-between">
      <div class="space-y-1">
        <h1 class="text-xl font-semibold">Ticket</h1>
        <div v-if="ticket" class="text-xs opacity-80">Priority: {{ labelPriority(ticket.priority) }} • Status: {{ labelStatus(ticket.status) }}</div>
      </div>

      <div class="flex gap-2">
        <NuxtLink to="/tickets" class="px-3 py-2 border border-black">Back</NuxtLink>
        <button class="px-3 py-2 border border-black" @click="refresh()" :disabled="pending">Refresh</button>
      </div>
    </header>

    <div v-if="pending" class="text-sm">Loading…</div>
    <div v-else-if="error" class="text-sm text-red-600">Failed to load ticket.</div>

    <template v-else-if="ticket">
      <section class="border border-black p-4 space-y-2">
        <div class="text-lg font-medium wrap-break-word">{{ ticket.title }}</div>

        <div v-if="ticket.description" class="text-sm whitespace-pre-wrap">
          {{ ticket.description }}
        </div>

        <div v-if="ticket.attachment_path" class="text-sm">
          Attachment: <span class="font-mono">{{ ticket.attachment_path }}</span>
        </div>

        <div class="text-xs opacity-80">Created: {{ new Date(ticket.created_at).toLocaleString() }} • Updated: {{ new Date(ticket.updated_at).toLocaleString() }}</div>
      </section>

      <!-- Quick actions -->
      <section class="border border-black p-4 space-y-3">
        <div class="text-sm font-medium">Actions</div>

        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-1">
            <label class="text-xs">Status</label>
            <div class="flex flex-wrap gap-2">
              <button class="px-3 py-2 border border-black" :disabled="actionSaving" @click="setStatus('open')">Open</button>
              <button class="px-3 py-2 border border-black" :disabled="actionSaving" @click="setStatus('in_progress')">In Progress</button>
              <button class="px-3 py-2 border border-black" :disabled="actionSaving" @click="setStatus('resolved')">Resolved</button>
              <button class="px-3 py-2 border border-black" :disabled="actionSaving" @click="setStatus('closed')">Closed</button>
            </div>
          </div>

          <div class="space-y-1">
            <label class="text-xs">Priority</label>
            <div class="flex flex-wrap gap-2">
              <button class="px-3 py-2 border border-black" :disabled="actionSaving" @click="setPriority('low')">Low</button>
              <button class="px-3 py-2 border border-black" :disabled="actionSaving" @click="setPriority('medium')">Medium</button>
              <button class="px-3 py-2 border border-black" :disabled="actionSaving" @click="setPriority('high')">High</button>
              <button class="px-3 py-2 border border-black" :disabled="actionSaving" @click="setPriority('urgent')">Urgent</button>
            </div>
          </div>
        </div>

        <div class="space-y-2">
          <label class="text-xs">Assignee</label>
          <select v-model="assignee" class="w-full border border-black p-2">
            <option v-for="u in orgUsers" :key="u.auth_user_id" :value="u.auth_user_id">{{ u.first_name }} {{ u.last_name }} ({{ u.role }})</option>
          </select>

          <input v-model="reassignNote" class="w-full border border-black p-2" maxlength="1000" placeholder="Note (optional) e.g. Görevi devral. Acil." />

          <button class="px-3 py-2 border border-black" :disabled="actionSaving" @click="setAssignee">Update Assignee</button>
        </div>

        <div v-if="serverError" class="text-sm text-red-600">{{ serverError }}</div>
      </section>

      <!-- Timeline -->
      <section class="border border-black p-4 space-y-3">
        <div class="text-sm font-medium">Timeline</div>

        <ul class="space-y-3">
          <li v-for="item in ticket.timeline" :key="item.id" class="border border-black p-3">
            <div class="text-xs opacity-80">{{ new Date(item.created_at).toLocaleString() }} • {{ item.type }} • {{ item.actor_id }}</div>

            <div class="text-sm mt-1 whitespace-pre-wrap">
              {{ timelineText(item) }}
            </div>

            <div v-if="item.type === 'assignee_changed' && item.data?.note" class="text-sm mt-2 border border-black p-2">Note: {{ item.data.note }}</div>
          </li>
        </ul>
      </section>

      <!-- Add comment -->
      <section class="border border-black p-4 space-y-2">
        <div class="text-sm font-medium">Add Comment</div>

        <textarea v-model="comment" rows="3" maxlength="5000" class="w-full border border-black p-2" />

        <button class="px-3 py-2 border border-black" :disabled="commentSaving" @click="addComment">
          {{ commentSaving ? "Sending…" : "Send" }}
        </button>
      </section>
    </template>
  </main>
</template>
