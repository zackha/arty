<script setup lang="ts">
const user = useSupabaseUser();

watchEffect(() => {
  if (user.value === null) navigateTo("/");
});

const { data, pending, error, refresh } = await useFetch("/api/tickets");

const tickets = computed(() => data.value?.tickets ?? []);

const labelPriority = (p: string) => (({ low: "Low", medium: "Medium", high: "High", urgent: "Urgent" }) as any)[p] ?? p;

const labelStatus = (s: string) => (({ open: "Open", in_progress: "In Progress", resolved: "Resolved", closed: "Closed" }) as any)[s] ?? s;
</script>

<template>
  <main class="p-4 max-w-3xl mx-auto space-y-4">
    <header class="flex items-center justify-between">
      <h1 class="text-xl font-semibold">Tickets</h1>
      <div class="flex gap-2">
        <NuxtLink to="/tickets/new" class="px-3 py-2 border border-black"> New Ticket </NuxtLink>
        <button class="px-3 py-2 border border-black" @click="refresh()" :disabled="pending">Refresh</button>
      </div>
    </header>

    <div v-if="pending" class="text-sm">Loading…</div>
    <div v-else-if="error" class="text-sm text-red-600">Failed to load tickets.</div>

    <ul v-else class="space-y-2">
      <li v-if="tickets.length === 0" class="text-sm">No tickets.</li>

      <li v-for="t in tickets" :key="t.id" class="border border-black p-3 flex items-start justify-between gap-3">
        <div class="min-w-0">
          <NuxtLink :to="`/tickets/${t.id}`" class="font-medium wrap-break-word">
            {{ t.title }}
          </NuxtLink>

          <div class="text-xs mt-1 space-x-2">
            <span>Priority: {{ labelPriority(t.priority) }}</span>
            <span>•</span>
            <span>Status: {{ labelStatus(t.status) }}</span>
          </div>

          <div class="text-xs mt-1 opacity-80">Updated: {{ new Date(t.updated_at).toLocaleString() }}</div>
        </div>

        <NuxtLink :to="`/tickets/${t.id}`" class="px-3 py-2 border border-black shrink-0"> Open </NuxtLink>
      </li>
    </ul>
  </main>
</template>
