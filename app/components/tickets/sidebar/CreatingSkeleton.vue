<template>
  <div class="skeleton-group flex w-full gap-2.5 p-0.5">
    <div class="skeleton-line size-4 shrink-0 rounded-full" />

    <div class="flex min-w-0 flex-1 flex-col space-y-2 text-left">
      <div class="flex items-start justify-between gap-6">
        <div class="skeleton-line h-4 w-full rounded-full" />

        <div class="flex shrink-0 items-center space-x-2.5">
          <div class="skeleton-line size-4 rounded-full" />
          <div class="skeleton-line h-4 w-8 rounded-full" />
          <div class="skeleton-line size-4 rounded-full" />
        </div>
      </div>

      <div class="flex items-center justify-between gap-4 text-black/50">
        <div class="flex items-center gap-1.5 whitespace-nowrap">
          <div class="skeleton-line h-3 w-6 rounded-full" />
          <span class="skeleton-line size-0.5 rounded-full" />
          <div class="skeleton-line h-3 w-20 rounded-full" />
          <span class="skeleton-line size-0.5 rounded-full" />
          <div class="skeleton-line h-3 w-10 rounded-full" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.skeleton-line {
  background: linear-gradient(180deg, rgb(224 224 224 / 0.95), rgb(214 214 214 / 0.9));
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.45);
  animation: skeleton-breathe 2.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}

.skeleton-group {
  position: relative;
  overflow: hidden;
}

.skeleton-group::after {
  content: "";
  position: absolute;
  inset: -40%;
  transform: translate3d(-35%, -35%, 0);
  background: linear-gradient(135deg, transparent 35%, rgb(255 255 255 / 0.16) 44%, rgb(255 255 255 / 0.52) 50%, rgb(255 255 255 / 0.16) 56%, transparent 65%);
  animation: skeleton-sheen 2s linear infinite;
}

@keyframes skeleton-breathe {
  0%,
  100% {
    opacity: 0.78;
  }
  50% {
    opacity: 0.98;
  }
}

@keyframes skeleton-sheen {
  0% {
    transform: translate3d(-35%, -35%, 0);
  }
  100% {
    transform: translate3d(35%, 35%, 0);
  }
}
</style>
