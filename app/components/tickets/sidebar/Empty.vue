<script setup lang="ts">
defineProps<{ isFiltered: boolean; unreadOnly: boolean; onClear: () => void }>();
</script>

<template>
  <!-- WhatsApp's empty chat list, measured from it: sizes, spacing, the drawings' boxes and where each state sits (its
       padding and the drawings' sideways shift) are its own, in Arty's font and colours. Search and filters have no button
       here: the search box's ✕ and the Tümü pill already clear them. -->
  <div class="flex flex-col items-center justify-center px-6 text-center" :class="unreadOnly ? 'pt-[1.0625rem]' : isFiltered ? 'pt-[0.5625rem]' : 'pb-[0.40625rem]'">
    <template v-if="unreadOnly">
      <svg
        viewBox="0 0 143.5 116"
        fill="none"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="w-[8.96875rem] -translate-x-[0.140625rem] stroke-zinc-900"
        aria-hidden="true">
        <g transform="rotate(-10 72 40)">
          <rect x="34" y="11" width="76" height="58" rx="13" class="fill-blue-100" />
          <path d="M48 31h46M48 44h28" />
        </g>
        <path d="M46 78.5 71.5 104 131.5 44" stroke-width="24" />
        <path d="M46 78.5 71.5 104 131.5 44" stroke-width="21" class="stroke-blue-400" />
        <path d="M124.25 .75Q126.313 6.938 132.5 9Q126.313 11.063 124.25 17.25Q122.188 11.063 116 9Q122.188 6.938 124.25 .75Z" class="fill-white" />
        <path d="M7.5 52Q9.188 57.063 14.25 58.75Q9.188 60.438 7.5 65.5Q5.813 60.438 .75 58.75Q5.813 57.063 7.5 52Z" class="fill-white" />
      </svg>
      <p class="mt-[2.46875rem] text-[1.3125rem] leading-7 text-neutral-950">Okunmamış talep yok</p>
      <p class="mt-[0.46875rem] text-[0.84375rem] leading-4.5 text-black/60">Hepsini okudun.</p>
      <button type="button" class="mt-6.5 h-10 cursor-pointer rounded-full px-4 text-[0.84375rem] font-semibold text-blue-600 hover:bg-blue-50" @click="onClear">
        Tüm talepleri göster
      </button>
    </template>
    <template v-else-if="isFiltered">
      <svg
        viewBox="0 0 136.5 104.5"
        fill="none"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="w-[8.53125rem] translate-x-[0.625rem] stroke-zinc-900"
        aria-hidden="true">
        <rect x=".75" y=".75" width="112.5" height="74" rx="26" class="fill-blue-100" />
        <path d="M27.5 28.75h54.5M27.5 48h38" />
        <path d="M114.5 77 130.25 98.25" stroke-width="12.5" />
        <path d="M114.5 77 130.25 98.25" stroke-width="9.5" class="stroke-blue-400" />
        <circle cx="97" cy="59.5" r="24.25" class="fill-blue-400" />
        <circle cx="97" cy="59.5" r="17.75" class="fill-blue-100" />
      </svg>
      <p class="mt-7 text-[1.3125rem] leading-7 text-neutral-950">Eşleşen talep bulunamadı</p>
    </template>
    <p v-else class="text-[0.84375rem] leading-4.5 text-black/60">Talep yok</p>
  </div>
</template>
