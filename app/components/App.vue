<!-- app/components/App.vue -->
<script setup lang="ts">
const { me, ensure } = useWorkspace();
const rightPane = useState("right-pane", () => "tickets");
await ensure();
</script>

<template>
  <div class="flex bg-black/5 h-screen">
    <AppSidebar :data="me || undefined" />
    <main class="flex min-w-0 flex-1 flex-col">
      <section class="flex h-screen m-3 ml-0 border border-black/15 overflow-hidden rounded-2xl">
        <Transition name="page" mode="out-in">
          <TicketWorkspace v-if="rightPane === 'tickets'" />
          <MessagesWorkspace v-else />
        </Transition>
      </section>
    </main>
  </div>
</template>
