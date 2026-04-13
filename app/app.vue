<template>
  <!-- بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّح۪يمِ -->
  <UApp>
    <NuxtPage />
    <Notivue v-slot="item">
      <Notification :item="item" />
    </Notivue>
  </UApp>
</template>
