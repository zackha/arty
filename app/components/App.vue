<script setup lang="ts">
const { me, ensure } = useWorkspace();
const rightPane = useState("right-pane", () => "tickets");
void ensure();
</script>

<template>
  <div class="fixed inset-0 flex overflow-hidden">
    <AppSidebar :data="me || undefined" />
    <main class="flex min-w-0 flex-1 flex-col overflow-hidden">
      <section class="m-3 ml-0 flex min-h-0 flex-1 overflow-hidden rounded-2xl border border-black/15 bg-white" data-reveal data-reveal-delay="90ms">
        <Transition name="page" mode="out-in">
          <Tickets v-if="rightPane === 'tickets'" />
          <Messages v-else-if="rightPane === 'messages'" />
          <Notes v-else />
        </Transition>
      </section>
    </main>
  </div>
</template>
