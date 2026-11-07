<script setup lang="ts">
defineProps<{ isFiltered: boolean; unreadOnly: boolean; onClear: () => void }>();
</script>

<template>
  <div class="flex flex-col items-center justify-center px-6 py-14 text-center">
    <template v-if="unreadOnly">
      <div class="inline-flex size-16 items-center justify-center rounded-full bg-black/5">
        <UiSystemIcon name="checkmark.circle.fill" weight="medium" class="size-7 text-black/30" />
      </div>
      <p class="mt-5 font-semibold text-black/60">Okunmamış talep yok</p>
      <button type="button" class="mt-2 cursor-pointer text-sm font-medium text-black/40 transition hover:text-black/60" @click="onClear">Tümünü göster</button>
    </template>
    <template v-else-if="isFiltered">
      <div class="inline-flex size-16 items-center justify-center rounded-full bg-black/5">
        <UiSystemIcon name="magnifyingglass" weight="medium" class="size-7 text-black/30" />
      </div>
      <p class="mt-5 font-semibold text-black/60">Eşleşen talep bulunamadı</p>
      <button type="button" class="mt-2 cursor-pointer text-sm font-medium text-black/40 transition hover:text-black/60" @click="onClear">Filtreleri temizle</button>
    </template>
    <template v-else>
      <div class="inline-flex size-16 items-center justify-center rounded-full bg-black/5">
        <UiSystemIcon name="archivebox" weight="medium" class="size-7 text-black/30" />
      </div>
      <p class="mt-5 font-semibold text-black/60">Henüz talep yok</p>
    </template>
  </div>
</template>
