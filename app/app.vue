<template>
  <!-- بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّح۪يمِ -->
  <UApp>
    <NuxtPage />
    <Notivue v-slot="item">
      <AppNotification :item="item" />
    </Notivue>
    <UiConfirmDialog />
  </UApp>
</template>
