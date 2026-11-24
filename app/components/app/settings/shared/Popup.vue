<script setup lang="ts" generic="T extends string">
// A macOS pop-up button (HIG: one of a few exclusive options): the current value and the up-down chevrons in a circle.
// Its Liquid Glass menu opens over it with the current item where the button is (Reka's item-aligned), checked at the
// start as macOS marks it. Nuxt UI's Select can't resolve its types through a generic, so the values pass it as strings.
defineProps<{ items: { label: string; value: T }[]; label: string }>();

const model = defineModel<T>({ required: true });
</script>

<template>
  <USelect
    :model-value="model as string"
    :items="items as { label: string; value: string }[]"
    value-key="value"
    :aria-label="label"
    :content="{ position: 'item-aligned' }"
    :ui="{
      base: SETTINGS_MENU_UI.trigger,
      value: 'font-normal',
      trailing: SETTINGS_MENU_UI.trailing,
      content: SETTINGS_MENU_UI.content,
      group: SETTINGS_MENU_UI.group,
      item: `${SETTINGS_MENU_UI.item} h-6 ps-6 pe-3`,
      itemTrailingIcon: 'hidden',
    }"
    @update:model-value="model = $event as T">
    <template #trailing>
      <span class="grid size-5 place-items-center rounded-full bg-black/[0.055] text-black/70">
        <UiSystemIcon name="chevron.up.chevron.down" weight="medium" class="size-2.5" />
      </span>
    </template>
    <template #item-leading="{ item }">
      <UiSystemIcon v-if="item.value === model" name="checkmark" weight="bold" class="absolute left-1.75 size-2.75" />
    </template>
  </USelect>
</template>
