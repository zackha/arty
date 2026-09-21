<script setup lang="ts">
const props = defineProps<{
  ticket?: any;
  item?: any;
  isNew?: boolean;
}>();

const actor = computed(() => props.ticket?.user_map?.[props.item?.actor_id]);
const assignee = computed(() => props.ticket?.user_map?.[props.item?.data?.to]);
</script>

<template>
  <div v-if="item?.type === 'status_changed'" class="flex items-center gap-1.5 py-0.5 pl-17 text-black/50">
    <div
      class="mr-1 flex size-8 shrink-0 items-center justify-center rounded-full text-white"
      :class="[STATUS_META[item.data?.to as TicketStatus]?.tab ?? STATUS_META.open.tab, isNew ? 'ring-1 ring-blue-400 ring-offset-1' : '']">
      <UiSystemIcon :name="STATUS_META[item.data?.to as TicketStatus]?.icon ?? STATUS_META.open.icon" weight="medium" class="size-4" />
    </div>

    <div class="min-w-0 leading-6 wrap-break-word">
      <template v-if="item?.data?.ai">
        <span class="mr-1 inline-flex translate-y-[-0.1em] align-middle">
          <span class="flex size-5 items-center justify-center rounded-full bg-linear-to-br from-violet-400 to-fuchsia-500 ring-1 ring-black/10 ring-inset">
            <UiSystemIcon name="sparkles.2" weight="medium" class="size-3 text-white" />
          </span>
        </span>
        <span class="font-medium text-black">Arty</span>
      </template>
      <template v-else>
        <span class="mr-1 inline-flex translate-y-[-0.1em] align-middle">
          <UiAvatar size="3xs" class="size-4.5" :path="actor?.avatar_path" :name="`${actor?.first_name ?? ''} ${actor?.last_name ?? ''}`.trim()" />
        </span>
        <span class="font-medium text-black">{{ actor?.first_name }}</span>
      </template>
      durumu
      <span class="font-medium text-black underline">{{ STATUS_META[item.data?.to as TicketStatus]?.label ?? item.data?.to }}</span>
      olarak güncelledi
      <UTooltip :delay-duration="0" :content="{ side: 'top' }">
        <NuxtTime locale="tr-TR" :datetime="item?.created_at" relative class="cursor-pointer text-black/30" />
        <template #content>
          <NuxtTime locale="tr-TR" :datetime="item?.created_at" year="numeric" month="long" day="numeric" hour="2-digit" minute="2-digit" />
        </template>
      </UTooltip>
      <TicketsDetailsViewCount
        v-if="ticket?.views"
        class="relative top-0.5 ml-1.5"
        :views="ticket.views"
        :since="item?.created_at ?? ''"
        :user-map="ticket?.user_map"
        :exclude-user-id="item?.actor_id"
        hide-count />
    </div>
  </div>

  <div v-else-if="item?.type === 'assignee_changed'" class="flex items-center gap-1.5 py-0.5 pl-17 text-black/50">
    <div class="mr-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-black/5" :class="isNew ? 'ring-1 ring-blue-400 ring-offset-1' : ''">
      <UiSystemIcon name="person.2" weight="medium" class="size-6" />
    </div>

    <div class="min-w-0 leading-6 wrap-break-word">
      <span class="mr-1 inline-flex translate-y-[-0.1em] align-middle">
        <UiAvatar size="3xs" class="size-4.5" :path="actor?.avatar_path" :name="`${actor?.first_name ?? ''} ${actor?.last_name ?? ''}`.trim()" />
      </span>
      <span class="font-medium text-black">{{ actor?.first_name }}</span>
      sorumluyu
      <span class="font-medium text-black underline">{{ assignee?.first_name }} {{ assignee?.last_name }}</span>
      olarak güncelledi
      <UTooltip :delay-duration="0" :content="{ side: 'top' }">
        <NuxtTime locale="tr-TR" :datetime="item?.created_at" relative class="cursor-pointer text-black/30 underline" />
        <template #content>
          <NuxtTime locale="tr-TR" :datetime="item?.created_at" year="numeric" month="long" day="numeric" hour="2-digit" minute="2-digit" />
        </template>
      </UTooltip>
      <TicketsDetailsViewCount
        v-if="ticket?.views"
        class="relative top-0.5 ml-1.5"
        :views="ticket.views"
        :since="item?.created_at ?? ''"
        :user-map="ticket?.user_map"
        :exclude-user-id="item?.actor_id"
        hide-count />
    </div>
  </div>

  <div v-else-if="item?.type === 'priority_changed'" class="flex items-center gap-1.5 py-0.5 pl-17 text-black/50">
    <div class="mr-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-black/5" :class="isNew ? 'ring-1 ring-blue-400 ring-offset-1' : ''">
      <UiSystemIcon name="tag" weight="medium" class="size-4.5" />
    </div>

    <div class="min-w-0 leading-6 wrap-break-word">
      <span class="mr-1 inline-flex translate-y-[-0.1em] align-middle">
        <UiAvatar size="3xs" class="size-4.5" :path="actor?.avatar_path" :name="`${actor?.first_name ?? ''} ${actor?.last_name ?? ''}`.trim()" />
      </span>
      <span class="font-medium text-black">{{ actor?.first_name }}</span>
      önceliği
      <span
        class="inline-flex items-center justify-center gap-1 rounded-full px-2 py-0.5 align-middle text-xs font-semibold"
        :class="PRIORITY_META[item.data?.to as TicketPriority]?.tone">
        <UIcon v-if="item?.data?.to === 'urgent'" :name="PRIORITY_META[item.data?.to as TicketPriority]?.icon" class="size-3" />
        {{ PRIORITY_META[item.data?.to as TicketPriority]?.label }}
      </span>
      olarak güncelledi
      <UTooltip :delay-duration="0" :content="{ side: 'top' }">
        <NuxtTime locale="tr-TR" :datetime="item?.created_at" relative class="cursor-pointer text-black/30 underline" />
        <template #content>
          <NuxtTime locale="tr-TR" :datetime="item?.created_at" year="numeric" month="long" day="numeric" hour="2-digit" minute="2-digit" />
        </template>
      </UTooltip>
      <TicketsDetailsViewCount
        v-if="ticket?.views"
        class="relative top-0.5 ml-1.5"
        :views="ticket.views"
        :since="item?.created_at ?? ''"
        :user-map="ticket?.user_map"
        :exclude-user-id="item?.actor_id"
        hide-count />
    </div>
  </div>
</template>
