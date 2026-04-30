<script setup lang="ts">
defineProps<{
  pending: boolean;
  ticket?: any;
}>();

const isDragging = ref(false);
provide("dragzoneActive", isDragging);
</script>

<template>
  <main id="ticket-detail-main" class="relative flex-1 bg-[#fafafa]">
    <Transition name="fade">
      <div v-if="isDragging" class="pointer-events-none absolute inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-white/90 backdrop-blur-xs">
        <div class="absolute inset-3 rounded-2xl border-2 border-dashed border-black/20" />
        <div class="flex size-16 items-center justify-center rounded-full bg-white shadow-md">
          <UIcon name="i-akar-icons-cloud-upload" class="size-8 text-black/70" />
        </div>
        <p class="text-sm font-semibold text-black">Dosyaları buraya bırak</p>
        <p class="text-xs text-black/60">Maksimum dosya boyutu 1MB</p>
      </div>
    </Transition>
    <div class="absolute inset-0 overflow-auto">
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
    </div>
  </main>
</template>
