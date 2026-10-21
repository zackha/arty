<script setup lang="ts">
defineProps<{
  pending: boolean;
  ticket?: any;
}>();

const isDragging = ref(false);
provide("dropzoneActive", isDragging);
</script>

<template>
  <main id="ticket-detail-main" class="@container relative flex-1 bg-[#fafafa]">
    <Transition name="fade">
      <UiDropzoneOverlay v-if="isDragging" />
    </Transition>

    <div class="absolute inset-0 overflow-auto">
      <Transition name="page" mode="out-in">
        <TicketsDetailsEmptyState v-if="!ticket" key="empty" />

        <!-- Wide: the meta column sits beside the thread. Narrow: it moves up into the status row (see Sidebar). -->
        <div v-else key="detail" class="mx-auto grid max-w-[59rem] grid-cols-[auto_1fr] gap-x-2 gap-y-3 px-6 py-7 @3xl:grid-cols-[5fr_2fr] @3xl:gap-x-9">
          <TicketsDetailsHeader :ticket="ticket" />

          <main class="col-span-full mt-4 min-w-0 space-y-6 @3xl:col-span-1">
            <section>
              <TicketsDetailsDescription :ticket="ticket" />
              <TicketsDetailsTimeline :ticket="ticket" :pending="pending" />
            </section>

            <TicketsDetailsCommentForm :ticket="ticket" />
          </main>

          <TicketsDetailsSidebar :ticket="ticket" />
        </div>
      </Transition>
    </div>
  </main>
</template>
