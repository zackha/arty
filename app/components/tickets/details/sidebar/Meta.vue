<script setup lang="ts">
import type { AvatarProps, SelectMenuItem } from "@nuxt/ui";

const props = defineProps<{
  ticket?: any;
}>();

const supabase = useSupabaseClient();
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
const assigneeItems = computed(() =>
  users.value.map(
    (u: any) =>
      ({
        label: `${u.first_name} ${u.last_name}`.trim(),
        value: u.auth_user_id,
        avatar: {
          src: u.avatar_path ? supabase.storage.from("user-avatars").getPublicUrl(u.avatar_path).data.publicUrl : "",
          alt: `${u.first_name} ${u.last_name}`.trim(),
          loading: "lazy" as const,
        },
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
        <UAvatar
          v-if="assignee"
          v-bind="assigneeItems.find((item) => item.value === assignee)?.avatar"
          :class="ui.leadingAvatar()"
          :size="ui.leadingAvatarSize() as AvatarProps['size']" />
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
