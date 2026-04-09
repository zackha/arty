<script setup lang="ts">
defineProps<{
  pending: boolean;
  ticket?: any;
}>();
</script>

<template>
  <main class="flex-1 overflow-auto bg-[#fafafa]">
    <Transition name="page" mode="out-in">
      <div v-if="pending" key="loading" class="flex h-full items-center justify-center">
        <UiSpinner class="size-4 text-black/35" />
      </div>

      <TicketsDetailsEmptyState v-else-if="!ticket" key="empty" />

      <div v-else key="detail" class="mx-auto max-w-4xl space-y-7 py-7">
        <TicketsDetailsHeader :ticket="ticket" />

        <div class="flex min-w-0 space-x-9">
          <main class="w-5/7 min-w-0 space-y-6">
            <section>
              <TicketsDetailsDescription :ticket="ticket" />
              <TicketsDetailsTimeline :ticket="ticket" />
            </section>

            <TicketsDetailsCommentForm :ticket="ticket" />
          </main>

          <TicketsDetailsSidebar :ticket="ticket" />
        </div>
      </div>
    </Transition>
  </main>
</template>
