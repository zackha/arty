<script setup lang="ts">
const query = defineModel<string>("query", { default: "" });

const clear = () => (query.value = "");
</script>

<template>
  <UInput
    v-model="query"
    placeholder="Talep ara veya #numara ile git"
    class="w-full rounded-full bg-desert-storm-50"
    :ui="{ trailing: 'pe-1', leading: 'ps-4.5', base: 'py-2 ps-12 pe-9 placeholder:text-black/55 placeholder:text-[0.9375rem]' }"
    size="xl"
    variant="none">
    <template #leading>
      <UiSystemIcon name="magnifyingglass" weight="medium" class="size-4.5 text-black/60" />
    </template>

    <template v-if="query" #trailing>
      <div class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-black/60 hover:bg-black/10 hover:text-black" @click="clear">
        <UiSystemIcon name="xmark" weight="medium" class="size-3.5" />
      </div>
    </template>
  </UInput>
</template>
