<template>
  <!-- بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّح۪يمِ -->
  <UApp :tooltip="{ delayDuration: 0 }">
    <NuxtPage />
    <Notivue v-slot="item">
      <AppNotification :item="item" />
    </Notivue>
    <UiConfirmDialog />
  </UApp>
</template>
