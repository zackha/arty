<script setup lang="ts">
const user = useSupabaseUser();
const supabase = useSupabaseClient();

useSeoMeta({ title: "Raysdesk..." });

const { data } = useLazyFetch("/api/tickets", { query: { scope: "incoming" } });
const tickets = computed(() => data.value?.tickets ?? []);

const avatarUrl = (p?: string | null) => {
  if (!p) return "";
  return supabase.storage.from("user-avatars").getPublicUrl(p).data.publicUrl;
};

const P: Record<string, string> = { low: "Düşük", medium: "Normal", high: "Yüksek", urgent: "Acil" };
const S: Record<string, string> = { open: "Açık", in_progress: "İşleniyor", resolved: "Tamamlandı", closed: "Kapandı" };

const labelPriority = (v: string) => P[v] ?? v;
const labelStatus = (v: string) => S[v] ?? v;
</script>

<template>
  <section v-if="!user" class="flex flex-col items-center">
    <p class="mb-3 text-black/50">basit ve sade bir talep yönetim sistemi.</p>
    <div class="flex items-center gap-2">
      <NuxtLink to="/login" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500"> Giriş Yap </NuxtLink>
      <NuxtLink to="/register" class="bg-red-600 px-1 py-0.5 text-white hover:bg-red-500"> Kayıt Ol </NuxtLink>
    </div>
  </section>

  <section v-else class="p-6 overflow-auto mx-auto">
    <Transition name="page" mode="out-in">
      <div v-if="!data">Yükleniyor...</div>
      <div v-else-if="!tickets.length" class="flex flex-col items-center justify-center space-y-3 text-black/50 h-screen">
        <UIcon name="i-akar-icons-open-envelope" class="size-6" /><span>Henüz talep yok</span>
      </div>
      <div v-else class="space-y-5">
        <div class="flex flex-col space-y-3 w-80">
          <NuxtLink :to="`/ticket/${t.id}`" v-for="t in tickets" :key="t.id" class="hover:bg-zinc-100 p-3 rounded-xl bg-white shadow transition flex space-x-2.5">
            <UTooltip :delay-duration="0" :text="`Durum: ${labelStatus(t.status)}`">
              <div
                class="size-4 text-white rounded-full flex shrink-0 items-center justify-center"
                :class="{
                  'bg-green-600': t.status === 'open',
                  'bg-amber-600': t.status === 'in_progress',
                  'bg-blue-600': t.status === 'resolved',
                  'bg-purple-600': t.status === 'closed',
                }"
              >
                <UIcon
                  :name="
                    t.status === 'closed'
                      ? 'i-akar-icons-circle-check-fill'
                      : t.status === 'in_progress'
                        ? 'i-akar-icons-circle-alert-fill'
                        : t.status === 'resolved'
                          ? 'i-akar-icons-circle-fill'
                          : 'i-akar-icons-radio-fill'
                  "
                  class="size-2.5 rounded-full"
                />
              </div>
            </UTooltip>
            <div class="flex flex-col space-y-2">
              <div class="flex space-x-2 items-start">
                <span class="line-clamp-2">{{ t.title }}</span>
                <p
                  class="inline-flex items-center px-1 text-[9px] rounded-full border"
                  :class="
                    t.priority === 'urgent'
                      ? ' border-red-500 bg-red-200 text-red-700'
                      : t.priority === 'high'
                        ? ' border-orange-500 bg-orange-200 text-orange-700'
                        : t.priority === 'medium'
                          ? ' border-blue-500 bg-blue-200 text-blue-700'
                          : ' border-slate-500 bg-slate-200 text-slate-700'
                  "
                >
                  <span class="tracking-wide font-semibold top-px relative">{{ labelPriority(t.priority) }}</span>
                </p>
              </div>
              <div class="flex items-center justify-between gap-4 text-black/50">
                <div class="flex items-center gap-2 whitespace-nowrap">
                  <UAvatar
                    :src="avatarUrl(t.created_by_user?.avatar_path)"
                    :alt="`${t.created_by_user?.first_name} ${t.created_by_user?.last_name}`"
                    size="3xs"
                    class="border border-black/5 shrink-0"
                  />
                  <div class="text-[11px] top-px relative">{{ t.created_by_user.first_name }} {{ t.created_by_user.last_name }}</div>
                  <span class="text-[7px] top-px relative">●</span>
                  <NuxtTime class="text-[11px] top-px relative" locale="tr-TR" :datetime="t.created_at" relative />
                </div>
                <div class="flex items-center gap-1.5">
                  <div v-if="t.comment_count > 0" class="relative items-center justify-center flex">
                    <UIcon name="i-akar-icons-chat-bubble" class="size-3" />
                    <span class="text-[7px] font-semibold absolute">{{ t.comment_count }}</span>
                  </div>
                  <UIcon v-if="t.has_attachments" name="i-akar-icons-attach" class="size-2.5" />
                </div>
              </div>
            </div>
          </NuxtLink>
        </div>
      </div>
    </Transition>
  </section>
</template>
