<script setup lang="ts">
defineProps<{
  pending: boolean;
  ticket?: any;
}>();
</script>

<template>
  <main id="ticket-detail-main" class="relative flex-1 overflow-auto bg-[#fafafa]">
    <Transition name="page" mode="out-in">
      <TicketsDetailsEmptyState v-if="!ticket" key="empty" />

      <div v-else key="detail" class="mx-auto max-w-4xl space-y-7 py-7">
        <TicketsDetailsHeader :ticket="ticket" />

        <div class="flex min-w-0 space-x-9">
          <main class="w-5/7 min-w-0 space-y-6">
            <section>
              <TicketsDetailsDescription :ticket="ticket" />
              <TicketsDetailsTimeline :ticket="ticket" :pending="pending" />
            </section>

            <TicketsDetailsCommentForm :ticket="ticket" />
          </main>

          <TicketsDetailsSidebar :ticket="ticket" />
        </div>
      </div>
    </Transition>
  </main>
</template>
