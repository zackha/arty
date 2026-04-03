<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
  item?: any;
}>();

const actor = computed(() => props.ticket?.user_map?.[props.item?.actor_id]);
const assignee = computed(() => props.ticket?.user_map?.[props.item?.data?.to]);
</script>

<template>
  <div v-if="item?.type === 'status_changed'" class="inline-flex items-center gap-1.5 py-0.5 pl-17 text-[#59636e]">
    <div class="mr-1 flex size-8 items-center justify-center rounded-full text-white" :class="STATUS_META[item.data?.to as TicketStatus]?.tab ?? STATUS_META.open.tab">
      <UiSystemIcon :name="STATUS_META[item.data?.to as TicketStatus]?.icon ?? STATUS_META.open.icon" weight="medium" class="size-4" />
    </div>

    <UiAvatar class="size-4.5 border border-zinc-300" :path="actor?.avatar_path" :name="`${actor?.first_name ?? ''} ${actor?.last_name ?? ''}`.trim()" />

    <span class="font-bold text-[#1f2328]">{{ actor?.first_name }}</span>
    durumu
    <span class="font-semibold text-[#1f2328] underline">{{ STATUS_META[item.data?.to as TicketStatus]?.label ?? item.data?.to }}</span>
    olarak güncelledi
    <NuxtTime locale="tr-TR" :datetime="item?.created_at" relative class="text-black/40" />
  </div>

  <div v-else-if="item?.type === 'assignee_changed'" class="inline-flex items-center gap-1.5 py-0.5 pl-17 text-[#59636e]">
    <div class="mr-1 flex size-8 items-center justify-center rounded-full bg-[#f6f8fa]">
      <UiSystemIcon name="person.2" weight="medium" class="size-6 text-[#59636e]" />
    </div>

    <UiAvatar class="size-4.5 border border-zinc-300" :path="actor?.avatar_path" :name="`${actor?.first_name ?? ''} ${actor?.last_name ?? ''}`.trim()" />

    <span class="font-bold text-[#1f2328]">{{ actor?.first_name }}</span>
    sorumluyu
    <span class="font-semibold text-[#1f2328] underline">{{ assignee?.first_name }} {{ assignee?.last_name }}</span>
    olarak güncelledi
    <NuxtTime locale="tr-TR" :datetime="item?.created_at" relative class="text-black/40" />
  </div>

  <div v-else-if="item?.type === 'priority_changed'" class="inline-flex items-center gap-1.5 py-0.5 pl-17 text-[#59636e]">
    <div class="mr-1 flex size-8 items-center justify-center rounded-full bg-[#f6f8fa]">
      <UiSystemIcon name="tag" weight="medium" class="size-4.5 text-[#59636e]" />
    </div>

    <UiAvatar class="size-4.5 border border-zinc-300" :path="actor?.avatar_path" :name="`${actor?.first_name ?? ''} ${actor?.last_name ?? ''}`.trim()" />

    <span class="font-bold text-[#1f2328]">{{ actor?.first_name }}</span>
    önceliği
    <p class="inline-flex items-center rounded-full px-1.5 py-0.5 text-xs font-semibold" :class="PRIORITY_META[item.data?.to as TicketPriority]?.tone">
      {{ PRIORITY_META[item.data?.to as TicketPriority]?.label }}
    </p>
    olarak güncelledi
    <NuxtTime locale="tr-TR" :datetime="item?.created_at" relative class="text-black/40" />
  </div>
</template>
