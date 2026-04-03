<template>
  <div class="relative flex flex-col">
    <div v-for="item in 5" :key="item" class="flex gap-2.5 border-t border-black/15 p-3 last:border-b">
      <span class="size-4 shrink-0 animate-pulse rounded-full bg-black/10"></span>

      <div class="flex min-w-0 flex-1 flex-col gap-2">
        <div class="flex items-start justify-between gap-2">
          <div class="flex flex-1 flex-col gap-1.5">
            <span class="h-3.5 w-full animate-pulse rounded bg-black/10"></span>
            <span class="h-3.5 w-2/3 animate-pulse rounded bg-black/10"></span>
          </div>

          <span class="h-5 w-12 shrink-0 animate-pulse rounded-full bg-black/10"></span>
        </div>

        <div class="flex items-center justify-between gap-4">
          <div class="flex w-40 items-center gap-2">
            <span class="size-5 shrink-0 animate-pulse rounded-full bg-black/10"></span>
            <span class="h-3 w-full animate-pulse rounded bg-black/10"></span>
          </div>

          <div class="flex w-14 items-center justify-end gap-2">
            <span class="h-3 w-5 animate-pulse rounded bg-black/10"></span>
            <span class="h-3 w-5 animate-pulse rounded bg-black/10"></span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
