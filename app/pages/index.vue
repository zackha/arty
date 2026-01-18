<!-- app/pages/index.vue -->
<script setup lang="ts">
import type { BadgeProps } from "@nuxt/ui";
const user = useSupabaseUser();

useSeoMeta({
  title: "Raysdesk...",
});

const { data, refresh } = useLazyFetch("/api/tickets");
const tickets = computed(() => data.value?.tickets ?? []);
const PRIORITY_LABELS: Record<string, string> = { low: "Düşük", medium: "Normal", high: "Yüksek", urgent: "Acil" };
const labelPriority = (p?: string) => PRIORITY_LABELS[(p ?? "").toLowerCase()] ?? p ?? "";
const PRIORITY_COLORS: Record<string, BadgeProps["color"]> = { low: "neutral", medium: "info", high: "warning", urgent: "error" };
const badgeColor = (p?: string): BadgeProps["color"] => PRIORITY_COLORS[(p ?? "").toLowerCase()] ?? "neutral";

const form = reactive({ title: "", description: "", attachmentPath: "", priority: "", assignedTo: "" });
const reset = () => Object.assign(form, { title: "", description: "", attachmentPath: "", priority: "", assignedTo: "" });
const { data: orgData } = useLazyFetch("/api/org");
const users = computed(() => orgData.value?.users ?? []);
const create = () => {
  $fetch("/api/tickets", { method: "POST", body: { ...form } }).then(() => {
    refresh();
    reset();
  });
};
</script>

<template>
  <div v-if="!user" class="flex flex-col items-center">
    <p class="mb-3 text-black/50">basit ve sade bir talep yönetim sistemi.</p>
    <div class="flex items-center gap-2">
      <NuxtLink to="/login" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500"> Giriş Yap </NuxtLink>
      <NuxtLink to="/register" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500"> Kayıt Ol </NuxtLink>
    </div>
  </div>

  <div v-else class="flex flex-col p-3 mx-auto space-y-8">
    <div class="border rounded border-dotted border-black/30">
      <input v-model="form.title" placeholder="Başlık" class="p-3 w-full bg-transparent outline-none" />
      <textarea v-model="form.description" placeholder="Açıklama yazın..." class="p-3 pt-0 w-full resize-none bg-transparent outline-none" />

      <div class="flex flex-col">
        <div class="gap-2 flex justify-end p-3">
          <select v-model="form.assignedTo" class="bg-black/10 outline-none">
            <option value="" disabled>Takipçi seç</option>
            <option v-for="u in users" :key="u.auth_user_id" :value="u.auth_user_id">{{ u.first_name }} {{ u.last_name }} ({{ u.role }})</option>
          </select>

          <select v-model="form.priority" class="bg-black/10 outline-none">
            <option value="" disabled>Öncelik seç</option>
            <option value="low">Düşük</option>
            <option value="medium">Normal</option>
            <option value="high">Yüksek</option>
            <option value="urgent">Acil</option>
          </select>
        </div>
        <div class="flex justify-between border-t border-dotted border-black/30 p-3 items-center">
          <span class="underline">attach</span> <button @click="create" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500 ml-8">Gönder</button>
        </div>
      </div>
    </div>

    <Transition name="page" mode="out-in">
      <div v-if="!data">Yükleniyor...</div>
      <div v-else-if="!tickets.length" class="flex flex-col items-center justify-center space-y-3 text-black/50 h-40 border border-dotted border-black/30 rounded">
        <UIcon name="i-dinkie-icons-pencil" class="size-6" /><span>Henüz talep yok</span>
      </div>
      <div v-else class="space-y-2">
        <div class="font-semibold ml-3">Talepler</div>
        <div class="flex flex-col space-y-3">
          <NuxtLink :to="`/ticket/${t.id}`" v-for="t in tickets" :key="t.id" class="border hover:bg-black/5 p-3 border-dotted border-black/30 rounded flex space-x-3">
            <div>{{ t.status === "closed" ? "🟣" : "🟢" }}</div>
            <div class="flex flex-col space-y-1">
              <div class="flex space-x-2 items-center flex-wrap">
                <span class="">{{ t.title }}</span>
                <UBadge class="font-bold rounded-full" :color="badgeColor(t.priority)" variant="subtle" size="xs">
                  {{ labelPriority(t.priority) }}
                </UBadge>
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
  </div>
</template>
