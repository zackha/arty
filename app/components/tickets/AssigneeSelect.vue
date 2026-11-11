<script setup lang="ts">
import type { SelectMenuItem, SelectMenuProps } from "@nuxt/ui";

// The assignee picker, of the new ticket form and of the ticket's assignee chip; each brings its own trigger (`leading`
// or the default slot, and `ui`). The person's description (their role or department) stands to the right of the name,
// and search finds it too. Only active people can be given a ticket: an assignee who has left stays listed but
// unselectable, so the picker can still name them.
const assignee = defineModel<string>({ required: true });
const props = defineProps<{ ui?: SelectMenuProps["ui"] }>();

const { me, activeUsers: users, userMap } = useWorkspace();

const items = computed(() => {
  const current = userMap.value.get(assignee.value);
  const people = current?.deactivated_at ? [...users.value, current] : users.value;
  return people.map(
    (u) =>
      ({
        label: personName(u),
        value: u.auth_user_id,
        description: u.description ?? undefined,
        isSelf: u.auth_user_id === me.value?.auth_user_id,
        disabled: Boolean(u.deactivated_at),
      }) satisfies SelectMenuItem,
  );
});
</script>

<template>
  <USelectMenu
    v-model="assignee"
    value-key="value"
    :items="items"
    :filter-fields="['label', 'description']"
    :search-input="{ placeholder: 'İsim ya da departman' }"
    :ui="{
      content: 'w-96',
      itemWrapper: 'flex-row items-center gap-3',
      itemLabel: 'max-w-3/4 shrink-0',
      itemDescription: 'ms-auto text-xs text-black/40',
      ...props.ui,
    }">
    <template v-if="$slots.leading" #leading="slotProps">
      <slot name="leading" v-bind="slotProps" />
    </template>
    <template v-if="$slots.default" #default="slotProps">
      <slot v-bind="slotProps" />
    </template>
    <template #item-leading="{ item }">
      <UiAvatar :user="userMap.get(item.value)" size="2xs" />
    </template>
    <template #item-label="{ item }">
      {{ item.label }}
      <span v-if="item.isSelf" class="ms-1 rounded-md bg-black/6 px-1.5 py-px text-[11px] font-medium text-black/50">Ben</span>
    </template>
  </USelectMenu>
</template>
