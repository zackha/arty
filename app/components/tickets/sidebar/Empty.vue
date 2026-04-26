<script setup lang="ts">
defineProps<{
  status: any;
  title: string;
  description: string;
}>();

const tab = defineModel<TicketWorkspaceTab | null>("tab", { default: "all" });
const query = defineModel<string>("query", { default: "" });
const priority = defineModel<TicketPriority[]>("priority", { default: () => [] });
const mineOnly = defineModel<boolean>("mineOnly", { default: false });

const showReset = computed(() => Boolean(query.value.trim()) || priority.value.length > 0 || mineOnly.value || tab.value !== "all");

const reset = () => {
  tab.value = "all";
  query.value = "";
  priority.value = [];
  mineOnly.value = false;
};
</script>

<template>
  <div class="flex flex-col items-center justify-center px-6 py-14 text-center">
    <div :class="status.tone" class="inline-flex size-22 items-center justify-center rounded-full">
      <UiSystemIcon :name="status.icon" weight="medium" class="size-12" />
    </div>

    <p class="mt-6 text-2xl font-bold">{{ title }}</p>
    <p class="mt-2">{{ description }}</p>

    <button v-if="showReset" type="button" class="mt-2 cursor-pointer font-medium transition" @click="reset">Tüm talepleri göster</button>
  </div>
</template>
