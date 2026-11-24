<script setup lang="ts">
// Picking someone from the organization in a sheet: a searchable Liquid Glass menu of people with their avatars. Drawn
// as a pop-up button showing who is picked, or with `row` as an action row of a grouped form whose content is the
// default slot (Sorumlu ekle…).
const props = defineProps<{ users: WorkspaceUser[]; label: string; row?: boolean }>();

const model = defineModel<string | undefined>();

const items = computed(() => props.users.map((user) => ({ label: personName(user), value: user.auth_user_id })));
const userById = (id: string) => props.users.find((user) => user.auth_user_id === id);
</script>

<template>
  <USelectMenu
    v-model="model"
    :items="items"
    value-key="value"
    :aria-label="label"
    placeholder="Seç"
    :search-input="{ placeholder: 'Ara', variant: 'none' }"
    :content="{ align: row ? 'start' : 'end' }"
    :ui="{
      base: row
        ? 'relative flex min-h-11 w-full gap-2.5 rounded-none bg-transparent px-2.5 py-2 text-blue-500 shadow-none ring-0 not-first:before:absolute not-first:before:inset-x-2.5 not-first:before:top-0 not-first:before:h-px not-first:before:bg-black/8 active:bg-black/3.5'
        : SETTINGS_MENU_UI.trigger,
      trailing: row ? 'hidden' : SETTINGS_MENU_UI.trailing,
      value: 'font-normal',
      placeholder: 'text-black/50',
      content: `${SETTINGS_MENU_UI.content} w-64`,
      group: SETTINGS_MENU_UI.group,
      input: 'border-b border-black/8',
      item: `${SETTINGS_MENU_UI.item} h-7 gap-2 ps-1.5 pe-3`,
      itemTrailingIcon: 'hidden',
      empty: 'text-black/50',
    }">
    <template v-if="row" #default>
      <slot />
    </template>
    <template v-else #trailing>
      <span class="grid size-5 place-items-center rounded-full bg-black/[0.055] text-black/70">
        <UiSystemIcon name="chevron.up.chevron.down" weight="medium" class="size-2.5" />
      </span>
    </template>
    <template #item-leading="{ item }">
      <UiAvatar :user="userById(item.value)" size="2xs" />
    </template>
  </USelectMenu>
</template>
