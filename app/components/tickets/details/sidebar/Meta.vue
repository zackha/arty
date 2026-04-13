<script setup lang="ts">
import type { SelectMenuItem } from "@nuxt/ui";

const props = defineProps<{
  ticket?: any;
}>();

const { me, users: workspaceUsers } = useWorkspace();
const { updateDetail, patchTicket } = useTickets();

const priorityItems = Object.entries(PRIORITY_META).map(([value, meta]) => ({
  label: meta.label,
  value,
  icon: meta.icon,
  ui: { itemLeadingIcon: meta.menuIconClass },
})) satisfies SelectMenuItem[];
const statusItems = Object.entries(STATUS_META)
  .filter(([key]) => key !== "all")
  .map(([value, meta]) => ({ label: meta.label, value, icon: meta.icon, iconClass: meta.menuIconClass })) satisfies SelectMenuItem[];

const users = computed(() => (workspaceUsers.value || []).filter((user: any) => user.auth_user_id !== props.ticket?.created_by));
const userName = (user?: any) => `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim();
const assigneeUser = computed(() => users.value.find((user: any) => user.auth_user_id === assignee.value) ?? props.ticket?.assigned_to_user);
const userById = (id: unknown) => users.value.find((user: any) => user.auth_user_id === id);
const assigneeItems = computed(() =>
  users.value.map(
    (u: any) =>
      ({
        label: userName(u),
        value: u.auth_user_id,
      }) satisfies SelectMenuItem,
  ),
);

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
      events: [
        ...(props.ticket.events || []),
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
      events: [
        ...(props.ticket.events || []),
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
      events: [
        ...(props.ticket.events || []),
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
  <h2 class="font-semibold">Talep Ayarları</h2>

  <div class="flex">
    <USelectMenu v-model="status" value-key="value" :content="{ align: 'start' }" :items="statusItems" :search-input="false">
      <template #leading>
        <UiSystemIcon
          v-if="status"
          :name="statusItems.find((item) => item.value === status)?.icon || STATUS_META.open.icon"
          weight="medium"
          :class="['size-4 shrink-0', statusItems.find((item) => item.value === status)?.iconClass]" />
      </template>
      <template #item-leading="{ item }">
        <UiSystemIcon :name="String(item.icon || STATUS_META.open.icon)" weight="medium" :class="['size-4 shrink-0', item.iconClass]" />
      </template>
    </USelectMenu>
  </div>
  <div class="flex">
    <USelectMenu v-model="assignee" value-key="value" :content="{ align: 'start' }" :items="assigneeItems" :search-input="{ placeholder: 'Kullanıcı ara...' }">
      <template #leading="{ ui }">
        <UiAvatar v-if="assigneeUser" :path="assigneeUser.avatar_path" :name="userName(assigneeUser)" :class="ui.leadingAvatar()" :size="ui.leadingAvatarSize()" />
      </template>
      <template #item-leading="{ item }">
        <UiAvatar :path="userById(item.value)?.avatar_path" :name="userName(userById(item.value))" size="2xs" />
      </template>
    </USelectMenu>
  </div>
  <div class="flex">
    <USelectMenu v-model="priority" value-key="value" :content="{ align: 'start' }" :items="priorityItems" :search-input="false">
      <template #leading>
        <UIcon
          v-if="priority"
          data-slot="leadingIcon"
          :name="priorityItems.find((item) => item.value === priority)?.icon"
          :class="['size-4 shrink-0', priorityItems.find((item) => item.value === priority)?.ui?.itemLeadingIcon]" />
      </template>
    </USelectMenu>
  </div>
</template>
