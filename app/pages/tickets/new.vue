<script setup lang="ts">
const user = useSupabaseUser();
watchEffect(() => {
  if (user.value === null) navigateTo("/");
});

const title = ref("");
const description = ref("");
const attachmentPath = ref("");
const priority = ref<"low" | "medium" | "high" | "urgent">("medium");
const assignedTo = ref("");

const saving = ref(false);
const serverError = ref("");

const { data: orgData, pending: orgPending, error: orgError } = await useFetch("/api/org");
const users = computed(() => orgData.value?.users ?? []);

watchEffect(() => {
  if (!assignedTo.value && users.value.length) assignedTo.value = users.value[0].auth_user_id;
});

const submit = async () => {
  serverError.value = "";
  saving.value = true;

  try {
    const res: any = await $fetch("/api/tickets", {
      method: "POST",
      body: {
        title: title.value,
        description: description.value || undefined,
        attachmentPath: attachmentPath.value || undefined,
        priority: priority.value,
        assignedTo: assignedTo.value,
      },
    });

    await navigateTo(`/tickets/${res.id}`);
  } catch (e: any) {
    serverError.value = e?.data?.statusMessage || e?.message || "Failed";
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <main class="p-4 max-w-2xl mx-auto space-y-4">
    <header class="flex items-center justify-between">
      <h1 class="text-xl font-semibold">New Ticket</h1>
      <NuxtLink to="/tickets" class="px-3 py-2 border border-black">Back</NuxtLink>
    </header>

    <div v-if="orgPending" class="text-sm">Loading users…</div>
    <div v-else-if="orgError" class="text-sm text-red-600">Failed to load org users.</div>

    <form v-else class="space-y-3 border border-black p-4" @submit.prevent="submit">
      <div class="space-y-1">
        <label class="text-sm">Title</label>
        <input v-model="title" required maxlength="200" class="w-full border border-black p-2" />
      </div>

      <div class="space-y-1">
        <label class="text-sm">Description (optional)</label>
        <textarea v-model="description" rows="4" maxlength="5000" class="w-full border border-black p-2" />
      </div>

      <div class="space-y-1">
        <label class="text-sm">Attachment path (optional)</label>
        <input v-model="attachmentPath" maxlength="1000" class="w-full border border-black p-2" placeholder="tickets/attachments/file.pdf" />
        <p class="text-xs opacity-70">Dosyayı Storage’a upload edip buraya path yazabilirsin.</p>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="space-y-1">
          <label class="text-sm">Priority</label>
          <select v-model="priority" class="w-full border border-black p-2">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>

        <div class="space-y-1">
          <label class="text-sm">Assignee</label>
          <select v-model="assignedTo" class="w-full border border-black p-2">
            <option v-for="u in users" :key="u.auth_user_id" :value="u.auth_user_id">{{ u.first_name }} {{ u.last_name }} ({{ u.role }})</option>
          </select>
        </div>
      </div>

      <div v-if="serverError" class="text-sm text-red-600">{{ serverError }}</div>

      <button class="px-3 py-2 border border-black" type="submit" :disabled="saving">
        {{ saving ? "Saving…" : "Create" }}
      </button>
    </form>
  </main>
</template>
