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
  <section v-if="!user" class="flex flex-col items-center">
    <p class="mb-3 text-black/50">basit ve sade bir talep yönetim sistemi.</p>
    <div class="flex items-center gap-2">
      <NuxtLink to="/login" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500"> Giriş Yap </NuxtLink>
      <NuxtLink to="/register" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500"> Kayıt Ol </NuxtLink>
    </div>
  </section>

  <section v-else class="flex flex-col p-3 mx-auto space-y-8 w-96">
    <Transition name="page" mode="out-in">
      <div v-if="!data">Yükleniyor...</div>
      <div v-else-if="!tickets.length" class="flex flex-col items-center justify-center space-y-3 text-black/50 h-40">
        <UIcon name="i-akar-icons-edit" class="size-6" /><span>Henüz talep yok</span>
      </div>
      <div v-else class="space-y-2">
        <div class="font-semibold ml-3">Taleplerim</div>
        <div class="flex flex-col space-y-3">
          <NuxtLink :to="`/ticket/${t.id}`" v-for="t in tickets" :key="t.id" class="border hover:bg-black/5 p-3 border-dotted border-black/30 rounded flex space-x-3">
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
