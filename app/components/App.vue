<script setup lang="ts">
const { me } = useWorkspace();
const route = useRoute();
const pane = useState("pane", () => (route.path.startsWith("/messages") ? "messages" : route.path.startsWith("/notes") ? "notes" : "tickets"));
</script>

<template>
  <div class="fixed inset-0 flex overflow-hidden">
    <AppSidebar :data="me || undefined" />
    <main class="flex min-w-0 flex-1 flex-col overflow-hidden">
      <section class="m-3 ml-0 flex min-h-0 flex-1 overflow-hidden rounded-2xl border border-black/15 bg-white">
        <Transition name="page" mode="out-in">
          <Tickets v-if="pane === 'tickets'" />
          <Messages v-else-if="pane === 'messages'" />
          <Notes v-else-if="pane === 'notes'" />
        </Transition>
      </section>
    </main>
    <AppCallIncoming />
    <AppCall />
    <AppScreenPicker />
  </div>
</template>
