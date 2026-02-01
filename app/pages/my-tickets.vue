<script setup lang="ts">
const user = useSupabaseUser();

useSeoMeta({ title: "Taleplerim" });

const { data, refresh } = useLazyFetch("/api/tickets", { query: { scope: "mine" } });
const tickets = computed(() => data.value?.tickets ?? []);

const ticketCreatedAt = useState<number>("ticket-created-at", () => 0);

watch(
  () => ticketCreatedAt.value,
  async () => {
    if (user.value) await refresh();
  },
);
</script>

<template>
  <section class="mx-auto p-6 overflow-auto">
    <Transition name="page" mode="out-in">
      <div v-if="!data">Yükleniyor...</div>
      <div v-else-if="!tickets.length" class="flex flex-col items-center justify-center space-y-3 text-black/50 h-screen">
        <UIcon name="i-akar-icons-paper-airplane" class="size-6" /><span>Henüz talep yok</span>
      </div>
      <div v-else class="space-y-5">
        <div class="flex items-center justify-center">
          <UIcon name="i-akar-icons-paper-airplane" class="size-3.5" />
          <div class="ml-3 text-sm mt-0.5">Taleplerim</div>
        </div>
        <div class="flex flex-col space-y-3">
          <NuxtLink :to="`/ticket/${t.id}`" v-for="t in tickets" :key="t.id" class="hover:bg-zinc-100 p-3 rounded-xl bg-white shadow transition flex space-x-3">
            <div>{{ t.status === "closed" ? "🟣" : "🟢" }}</div>
            <div class="flex flex-col space-y-1">
              <div class="flex space-x-2 items-center flex-wrap">
                <span>{{ t.title }}</span>
              </div>
              <div class="text-black/50 flex space-x-1">
                <span>{{ t.created_by_user.first_name }} {{ t.created_by_user.last_name }} -</span>
                <NuxtTime locale="tr-TR" :datetime="t.created_at" relative />
              </div>
            </div>
          </NuxtLink>
        </div>
      </div>
    </Transition>
  </section>
</template>
