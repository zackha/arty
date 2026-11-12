<script setup lang="ts">
const props = defineProps<{ item: any }>();

const isLoading = computed(() => props.item.type === "promise");
const isResolve = computed(() => props.item.type === "promise-resolve");
const isReject = computed(() => props.item.type === "promise-reject");
const isPromise = computed(() => isLoading.value || isResolve.value || isReject.value);
</script>

<template>
  <Transition v-if="isPromise" name="fade" mode="out-in">
    <!-- Loading -->
    <div
      v-if="isLoading"
      key="loading"
      class="flex items-center gap-2.5 rounded-2xl bg-white px-4 py-3.5 shadow-card"
      :aria-live="item.ariaLive"
      :role="item.ariaRole"
      aria-atomic="true">
      <UiSpinner class="size-4 shrink-0 text-black/30" />
      <p class="truncate font-medium text-black/60">{{ item.message }}</p>
    </div>

    <!-- Resolve -->
    <div v-else-if="isResolve" key="resolve" class="w-72 overflow-hidden rounded-2xl bg-white shadow-card" :aria-live="item.ariaLive" :role="item.ariaRole" aria-atomic="true">
      <div class="flex items-start gap-2.5 px-4 pt-4 pb-3">
        <UIcon name="i-akar-icons-circle-check-fill" class="size-4.5 shrink-0 text-green-500" />
        <div class="min-w-0 flex-1">
          <p class="mb-2.5 line-clamp-2 leading-snug font-medium">Talep Oluşturuldu</p>

          <span class="mb-1.5 line-clamp-2 leading-snug">
            <span>#{{ item.props?.number }}</span> {{ item.message }}
          </span>
          <NuxtLink v-if="item.props?.number != null" :to="`/ticket/${item.props.number}`" class="font-medium text-blue-500 transition hover:text-black" @click="item.clear()">
            Talebi göster
          </NuxtLink>
        </div>
        <button class="shrink-0 cursor-pointer text-black/60 transition hover:text-black/50" @click="item.clear()">
          <UIcon name="i-akar-icons-cross" class="size-4" />
        </button>
      </div>
    </div>

    <!-- Reject -->
    <div
      v-else
      key="reject"
      class="flex w-72 items-center gap-2.5 rounded-2xl bg-white px-4 py-3.5 shadow-card"
      :aria-live="item.ariaLive"
      :role="item.ariaRole"
      aria-atomic="true">
      <UIcon name="i-akar-icons-circle-x-fill" class="size-4 shrink-0 text-red-500" />
      <p class="truncate font-semibold text-black/75">{{ item.message }}</p>
      <button class="ml-auto shrink-0 cursor-pointer text-black/25 transition hover:text-black/50" @click="item.clear()">
        <UIcon name="i-akar-icons-cross" class="size-4" />
      </button>
    </div>
  </Transition>

  <!-- Diğer bildirim tipleri -->
  <Notification v-else :item="item" />
</template>
