<script setup lang="ts">
import type { SelectMenuItem } from "@nuxt/ui";

const props = defineProps<{
  ticket?: any;
}>();

const { me, activeUsers: users, userMap } = useWorkspace();
const { patchActive, update, refreshActiveDetail } = useTickets();

const priorityItems = Object.entries(PRIORITY_META).map(([value, meta]) => ({
  label: meta.label,
  value,
  icon: meta.icon,
  ui: { itemLeadingIcon: meta.menuIconClass },
})) satisfies SelectMenuItem[];
const userById = (id: unknown) => userMap.value.get(id as string);
const assigneeUser = computed(() => userById(assignee.value) ?? props.ticket?.assigned_to_user);
// Only active people can be given a ticket. An assignee who has left stays listed but unselectable, so the picker can still name them.
const assigneeItems = computed(() => {
  const current = userById(assignee.value);
  const people = current?.deactivated_at ? [...users.value, current] : users.value;
  return people.map((u: any) => {
    const isSelf = u.auth_user_id === me.value?.auth_user_id;
    return {
      label: isSelf ? `${personName(u)} (Ben)` : personName(u),
      value: u.auth_user_id,
      disabled: Boolean(u.deactivated_at),
    } satisfies SelectMenuItem;
  });
});

const assignee = computed({
  get: () => (props.ticket?.assigned_to ? String(props.ticket.assigned_to) : ""),
  set: async (value) => {
    if (!props.ticket || props.ticket.assigned_to === value) return;

    const assignedUser = userById(value) ?? props.ticket.assigned_to_user;
    const userMap = { ...(props.ticket.user_map || {}) };

    if (assignedUser?.auth_user_id && !userMap[assignedUser.auth_user_id]) {
      userMap[assignedUser.auth_user_id] = assignedUser;
    }

    const localId = crypto.randomUUID();
    patchActive({
      assigned_to: value,
      assigned_to_user: assignedUser,
      user_map: userMap,
      events: [
        ...(props.ticket.events || []),
        {
          id: `local-${localId}`,
          __key: `assignee-${localId}`,
          type: "assignee_changed",
          actor_id: me.value?.auth_user_id ?? null,
          created_at: new Date().toISOString(),
          data: {
            from: props.ticket.assigned_to,
            to: value,
          },
        },
      ],
    });

    try {
      await update({ assignedTo: value }, props.ticket.id);
    } catch {
      push.error("Sorumlu güncellenemedi");
      await refreshActiveDetail();
    }
  },
});

const priority = computed({
  get: () => props.ticket?.priority ?? "",
  set: async (value) => {
    if (!props.ticket || props.ticket.priority === value) return;

    const localId = crypto.randomUUID();
    patchActive({
      priority: value,
      events: [
        ...(props.ticket.events || []),
        {
          id: `local-${localId}`,
          __key: `priority-${localId}`,
          type: "priority_changed",
          actor_id: me.value?.auth_user_id ?? null,
          created_at: new Date().toISOString(),
          data: {
            from: props.ticket.priority,
            to: value,
          },
        },
      ],
    });

    try {
      await update({ priority: value }, props.ticket.id);
    } catch {
      push.error("Öncelik güncellenemedi");
      await refreshActiveDetail();
    }
  },
});
</script>

<template>
  <div class="flex">
    <USelectMenu v-model="assignee" value-key="value" :content="{ align: 'start' }" :items="assigneeItems" :search-input="{ placeholder: 'Kullanıcı ara...' }">
      <template #leading="{ ui }">
        <UiAvatar v-if="assigneeUser" :user="assigneeUser" :class="ui.leadingAvatar()" :size="ui.leadingAvatarSize()" />
      </template>
      <template #item-leading="{ item }">
        <UiAvatar :user="userById(item.value)" size="2xs" />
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
