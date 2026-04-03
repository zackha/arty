<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
}>();

const { me, users: workspaceUsers } = useWorkspace();
const { updateDetail, patchTicket } = useTickets();

const users = computed(() => (workspaceUsers.value || []).filter((user: any) => user.auth_user_id !== props.ticket?.created_by));

const assignee = computed({
  get: () => (props.ticket?.assigned_to ? String(props.ticket.assigned_to) : ""),
  set: async (value) => {
    if (!props.ticket || props.ticket.assigned_to === value) return;

    const assignedUser = users.value.find((user: any) => user.auth_user_id === value) ?? props.ticket.assigned_to_user;
    const userMap = { ...(props.ticket.user_map || {}) };

    if (assignedUser?.auth_user_id && !userMap[assignedUser.auth_user_id]) {
      userMap[assignedUser.auth_user_id] = assignedUser;
    }

    updateDetail({
      assigned_to: value,
      assigned_to_user: assignedUser,
      user_map: userMap,
      timeline: [
        ...(props.ticket.timeline || []),
        {
          id: `local-${crypto.randomUUID()}`,
          __key: `assignee-${crypto.randomUUID()}`,
          type: "assignee_changed",
          actor_id: me.value?.auth_user_id ?? me.value?.id ?? props.ticket.created_by_user?.auth_user_id ?? null,
          created_at: new Date().toISOString(),
          data: {
            from: props.ticket.assigned_to,
            to: value,
          },
        },
      ],
    });

    await patchTicket({ assignedTo: value }, props.ticket.id);
  },
});

const status = computed({
  get: () => props.ticket?.status ?? "",
  set: async (value) => {
    if (!props.ticket || props.ticket.status === value) return;

    updateDetail({
      status: value,
      timeline: [
        ...(props.ticket.timeline || []),
        {
          id: `local-${crypto.randomUUID()}`,
          __key: `status-${crypto.randomUUID()}`,
          type: "status_changed",
          actor_id: me.value?.auth_user_id ?? me.value?.id ?? props.ticket.created_by_user?.auth_user_id ?? null,
          created_at: new Date().toISOString(),
          data: {
            from: props.ticket.status,
            to: value,
          },
        },
      ],
    });

    await patchTicket({ status: value }, props.ticket.id);
  },
});

const priority = computed({
  get: () => props.ticket?.priority ?? "",
  set: async (value) => {
    if (!props.ticket || props.ticket.priority === value) return;

    updateDetail({
      priority: value,
      timeline: [
        ...(props.ticket.timeline || []),
        {
          id: `local-${crypto.randomUUID()}`,
          __key: `priority-${crypto.randomUUID()}`,
          type: "priority_changed",
          actor_id: me.value?.auth_user_id ?? me.value?.id ?? props.ticket.created_by_user?.auth_user_id ?? null,
          created_at: new Date().toISOString(),
          data: {
            from: props.ticket.priority,
            to: value,
          },
        },
      ],
    });

    await patchTicket({ priority: value }, props.ticket.id);
  },
});
</script>

<template>
  <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 pb-3">
    <h2 class="font-semibold">Sorumlu</h2>
    <dd>
      <select v-model="assignee" class="bg-black/10 outline-none">
        <option v-for="user in users" :key="user.auth_user_id" :value="user.auth_user_id">{{ user.first_name }} {{ user.last_name }}</option>
      </select>
    </dd>

    <h2 class="font-semibold">Durum</h2>
    <dd>
      <select v-model="status" class="bg-black/10 outline-none">
        <option v-for="(meta, key) in STATUS_META" v-show="key !== 'all'" :key="key" :value="key">{{ meta.label }}</option>
      </select>
    </dd>

    <h2 class="font-semibold">Öncelik</h2>
    <dd>
      <select v-model="priority" class="bg-black/10 outline-none">
        <option v-for="(meta, key) in PRIORITY_META" :key="key" :value="key">{{ meta.label }}</option>
      </select>
    </dd>
  </dl>
</template>
