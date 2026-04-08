<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
  item?: any;
}>();

const actor = computed(() => props.ticket?.user_map?.[props.item?.actor_id]);
const assignee = computed(() => props.ticket?.user_map?.[props.item?.data?.to]);
</script>

<template>
  <div v-if="item?.type === 'status_changed'" class="flex items-center gap-1.5 py-0.5 pl-17 text-[#59636e]">
    <div class="mr-1 flex size-8 shrink-0 items-center justify-center rounded-full text-white" :class="STATUS_META[item.data?.to as TicketStatus]?.tab ?? STATUS_META.open.tab">
      <UiSystemIcon :name="STATUS_META[item.data?.to as TicketStatus]?.icon ?? STATUS_META.open.icon" weight="medium" class="size-4" />
    </div>

    <div class="min-w-0 leading-6 wrap-break-word">
      <span class="mr-1 inline-flex -translate-y-[0.1em] align-middle">
        <UiAvatar size="3xs" class="size-4.5" :path="actor?.avatar_path" :name="`${actor?.first_name ?? ''} ${actor?.last_name ?? ''}`.trim()" />
      </span>
      <span class="font-bold text-[#1f2328]">{{ actor?.first_name }}</span>
      durumu
      <span class="font-semibold text-[#1f2328] underline">{{ STATUS_META[item.data?.to as TicketStatus]?.label ?? item.data?.to }}</span>
      olarak güncelledi
      <NuxtTime locale="tr-TR" :datetime="item?.created_at" relative class="text-black/40" />
    </div>
  </div>

  <div v-else-if="item?.type === 'assignee_changed'" class="flex items-center gap-1.5 py-0.5 pl-17 text-[#59636e]">
    <div class="mr-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f6f8fa]">
      <UiSystemIcon name="person.2" weight="medium" class="size-6 text-[#59636e]" />
    </div>

    <div class="min-w-0 leading-6 wrap-break-word">
      <span class="mr-1 inline-flex -translate-y-[0.1em] align-middle">
        <UiAvatar size="3xs" class="size-4.5" :path="actor?.avatar_path" :name="`${actor?.first_name ?? ''} ${actor?.last_name ?? ''}`.trim()" />
      </span>
      <span class="font-bold text-[#1f2328]">{{ actor?.first_name }}</span>
      sorumluyu
      <span class="font-semibold text-[#1f2328] underline">{{ assignee?.first_name }} {{ assignee?.last_name }}</span>
      olarak güncelledi
      <NuxtTime locale="tr-TR" :datetime="item?.created_at" relative class="text-black/40" />
    </div>
  </div>

  <div v-else-if="item?.type === 'priority_changed'" class="flex items-center gap-1.5 py-0.5 pl-17 text-[#59636e]">
    <div class="mr-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f6f8fa]">
      <UiSystemIcon name="tag" weight="medium" class="size-4.5 text-[#59636e]" />
    </div>

    <div class="min-w-0 leading-6 wrap-break-word">
      <span class="mr-1 inline-flex -translate-y-[0.1em] align-middle">
        <UiAvatar size="3xs" class="size-4.5" :path="actor?.avatar_path" :name="`${actor?.first_name ?? ''} ${actor?.last_name ?? ''}`.trim()" />
      </span>
      <span class="font-bold text-[#1f2328]">{{ actor?.first_name }}</span>
      önceliği
      <span
        class="inline-flex items-center justify-center gap-1 rounded-full px-2 py-0.5 align-middle text-xs font-semibold"
        :class="PRIORITY_META[item.data?.to as TicketPriority]?.tone">
        <UIcon v-if="item?.data?.to === 'urgent'" :name="PRIORITY_META[item.data?.to as TicketPriority]?.icon" class="size-3" />
        {{ PRIORITY_META[item.data?.to as TicketPriority]?.label }}
      </span>
      olarak güncelledi
      <NuxtTime locale="tr-TR" :datetime="item?.created_at" relative class="text-black/40" />
    </div>
  </div>
</template>
