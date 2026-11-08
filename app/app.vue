<template>
  <!-- بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّح۪يمِ -->
  <UApp :tooltip="{ delayDuration: 0 }">
    <NuxtPage />
    <Notivue v-slot="item">
      <!-- A notification sits outside any open modal or popover: pressing it (its close, its link) or focusing it
           would count as outside and dismiss that too, so neither reaches the document's outside listeners -->
      <div @pointerdown.stop @focusin.stop>
        <AppNotification :item="item" />
      </div>
    </Notivue>
    <UiConfirmDialog />
  </UApp>
</template>
