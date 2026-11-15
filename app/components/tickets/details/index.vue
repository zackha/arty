<script setup lang="ts">
defineProps<{
  pending: boolean;
  ticket?: any;
}>();

const isDragging = ref(false);
provide("dropzoneActive", isDragging);
</script>

<template>
  <main id="ticket-detail-main" class="@container relative flex-1 bg-zinc-50">
    <Transition name="fade">
      <UiDropzoneOverlay v-if="isDragging" />
    </Transition>

    <UiScrollFade color="zinc-50" class="absolute inset-0">
      <Transition name="page" mode="out-in">
        <!-- With no ticket open, Arty's glass mark rests in the middle of the pane -->
        <img v-if="!ticket" key="empty" src="/brand/logo-glass.png" alt="" width="1254" height="1254" draggable="false" class="absolute inset-0 m-auto size-64 select-none" />

        <!-- Wide: the properties stand in their own column beside the thread, in view as it scrolls. Narrow: they sit
             under the title (see Header). -->
        <div v-else key="detail" class="mx-auto grid max-w-[59rem] px-6 pt-8 pb-7 @3xl:grid-cols-[5fr_2fr] @3xl:gap-x-9">
          <TicketsDetailsHeader :ticket="ticket" class="mb-7 @3xl:col-span-full" />

          <div class="min-w-0">
            <section>
              <TicketsDetailsDescription :ticket="ticket" />
              <TicketsDetailsTimeline :ticket="ticket" :pending="pending" />
            </section>

            <TicketsDetailsCommentForm :ticket="ticket" class="mt-6" />
          </div>

          <!-- Above the scroll fade, so the properties stay readable and in reach as they stick -->
          <aside class="hidden @3xl:block">
            <TicketsDetailsProperties :ticket="ticket" column class="sticky top-6 z-20" />
          </aside>
        </div>
      </Transition>
    </UiScrollFade>
  </main>
</template>
