<script setup lang="ts">
import { toast } from "vue-sonner";

useSeoMeta({ title: "Skarp" });
definePageMeta({ middleware: "auth" });

const supabase = useSupabaseClient();
const requestFetch = useRequestFetch();
const { updateMe, updateOrganization } = useWorkspace();
const { uploadOrgLogo } = useFileStorage();

const authUser = (await supabase.auth.getUser()).data.user;
const initialName = (String(authUser?.email ?? "").split("@")[0] || "").replace(/[._-]+/g, " ").trim();

const state = reactive({
  step: 1 as 1 | 2,
  pending: false,
  name: initialName,
  organizationName: `${initialName} Organizasyonu`.trim(),
  logoFile: null as File | null,
  logoPreview: "",
  invites: [{ firstName: "", lastName: "", email: "" }],
});

const updateLogo = (file: File | null) => {
  state.logoFile = file;
  state.logoPreview = file ? URL.createObjectURL(file) : "";
};

const submit = async () => {
  const name = state.name.trim();
  const organizationName = state.organizationName.trim();
  if (!name || !organizationName) return;
  if (state.step === 1) return void (state.step = 2);

  const [firstName = "", ...rest] = name.split(/\s+/).filter(Boolean);
  const lastName = rest.join(" ") || firstName;
  const users = state.invites
    .map((invite) => ({
      firstName: invite.firstName.trim(),
      lastName: invite.lastName.trim(),
      email: invite.email.trim(),
    }))
    .filter((invite) => invite.firstName || invite.lastName || invite.email);

  if (users.some((invite) => !invite.firstName || !invite.lastName || !invite.email)) return;

  state.pending = true;

  try {
    const { orgId } = await requestFetch<{ orgId: string }>("/api/onboarding/complete", {
      method: "POST",
      body: { firstName, lastName, organizationName, users },
    });

    await updateMe({ firstName, lastName });
    await updateOrganization({ name: organizationName, logoPath: state.logoFile ? await uploadOrgLogo(orgId, state.logoFile) : undefined });
    await supabase.auth.refreshSession();
    await navigateTo("/");
  } catch (error: any) {
    toast.error(error?.data?.statusMessage || error?.message || "Kurulum tamamlanamadi.");
  } finally {
    state.pending = false;
  }
};
</script>

<template>
  <UiAuthLayout>
    <section class="container my-auto h-full w-full px-6 py-10 sm:px-10">
      <form class="flex size-full flex-col overflow-hidden rounded-3xl bg-white shadow-xl" @submit.prevent="submit">
        <div class="flex flex-1 flex-col px-6 py-10 sm:px-12 sm:py-12">
          <img src="/logo.svg" alt="Skarp" class="size-18" />

          <div class="mx-auto w-full max-w-md">
            <h1 class="text-3xl font-bold tracking-tight text-balance text-black">
              {{ state.step === 1 ? "Ekibinizin çalışma alanını kişiselleştirin" : "Ekibinizi davet edin" }}
            </h1>
            <p class="mt-2 text-base leading-6 text-zinc-500">
              {{ state.step === 1 ? "İlk ayarları girin, kalan her şey hazır." : "İstersen şimdi kullanıcı ekle, istersen bu adımı boş geç." }}
            </p>

            <div v-if="state.step === 1" class="mt-8 space-y-6">
              <UiImageUploadField
                :preview-url="state.logoPreview"
                :preview-alt="state.organizationName"
                select-label="Logo seç"
                remove-label="Logoyu kaldır"
                @select="updateLogo"
                @remove="updateLogo(null)">
                <template #preview>
                  <UiAvatar :src="state.logoPreview" :alt="state.organizationName" size="3xl" class="size-28 shadow-xl" />
                </template>
              </UiImageUploadField>

              <div class="mt-8 space-y-2 text-left">
                <label class="block px-1 font-medium text-black">Organizasyon Adı</label>
                <input
                  v-model="state.organizationName"
                  maxlength="200"
                  placeholder="Çalışma alanınızın adı..."
                  class="h-14 w-full rounded-xl border border-black/10 bg-white px-4 text-base text-zinc-900 transition outline-none focus:border-black/25 focus:shadow-sm" />
              </div>

              <div class="space-y-2 text-left">
                <label class="block px-1 font-medium text-black">Adınız ve Soyadınız</label>
                <input
                  v-model="state.name"
                  maxlength="200"
                  placeholder="Sizin adınız ve soyadınız..."
                  class="h-14 w-full rounded-xl border border-black/10 bg-white px-4 text-base text-zinc-900 transition outline-none focus:border-black/25 focus:shadow-sm" />
              </div>
            </div>

            <div v-else class="mt-8 space-y-3">
              <div
                v-for="(invite, index) in state.invites"
                :key="index"
                class="grid gap-3 rounded-2xl border border-black/10 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.5fr)_auto]">
                <input
                  v-model="invite.firstName"
                  maxlength="100"
                  placeholder="Ad"
                  class="h-12 min-w-0 rounded-xl border border-black/10 bg-white px-4 text-base text-zinc-900 transition outline-none focus:border-black/25 focus:shadow-sm" />
                <input
                  v-model="invite.lastName"
                  maxlength="100"
                  placeholder="Soyad"
                  class="h-12 min-w-0 rounded-xl border border-black/10 bg-white px-4 text-base text-zinc-900 transition outline-none focus:border-black/25 focus:shadow-sm" />
                <input
                  v-model="invite.email"
                  type="email"
                  maxlength="255"
                  placeholder="E-posta"
                  class="h-12 min-w-0 rounded-xl border border-black/10 bg-white px-4 text-base text-zinc-900 transition outline-none focus:border-black/25 focus:shadow-sm" />
                <button
                  type="button"
                  class="h-12 rounded-xl border border-black/10 px-4 font-medium text-zinc-700 transition hover:bg-black/5 disabled:opacity-50"
                  :disabled="state.pending"
                  @click="state.invites.splice(index, 1)">
                  Sil
                </button>
              </div>

              <button
                type="button"
                class="h-12 rounded-xl border border-black/10 px-4 font-medium text-zinc-700 transition hover:bg-black/5"
                :disabled="state.pending"
                @click="state.invites.push({ firstName: '', lastName: '', email: '' })">
                Kullanıcı ekle
              </button>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between border-t border-black/6 bg-zinc-50 px-6 py-4 sm:px-8">
          <button
            type="button"
            class="h-12 rounded-xl border border-black/10 px-4 font-medium text-zinc-700 transition hover:bg-black/5 disabled:opacity-50"
            :disabled="state.step === 1 || state.pending"
            @click="state.step = 1">
            Geri
          </button>

          <button
            type="submit"
            class="h-12 rounded-xl bg-black px-5 font-medium text-white transition hover:bg-black/85 disabled:opacity-50"
            :disabled="
              state.pending ||
              !state.organizationName.trim() ||
              !state.name.trim() ||
              (state.step === 2 &&
                state.invites.some(
                  (invite) =>
                    (invite.firstName.trim() || invite.lastName.trim() || invite.email.trim()) && (!invite.firstName.trim() || !invite.lastName.trim() || !invite.email.trim()),
                ))
            ">
            {{ state.step === 1 ? "Devam" : state.pending ? "Kaydediliyor..." : "Kurulumu tamamla" }}
          </button>
        </div>
      </form>
    </section>
  </UiAuthLayout>
</template>
