<script setup lang="ts">
import { toast } from "vue-sonner";

useSeoMeta({ title: "Skarp" });
definePageMeta({ middleware: "auth" });

const supabase = useSupabaseClient();
const requestFetch = useRequestFetch();
const { updateMe, updateOrganization } = useWorkspace();
const { uploadOrgLogo } = useFileStorage();

const authUser = (await supabase.auth.getUser()).data.user;
const [emailFirstName = "", ...emailLastName] = (String(authUser?.email ?? "").split("@")[0] || "")
  .replace(/[._-]+/g, " ")
  .trim()
  .split(/\s+/)
  .filter(Boolean);
const formatName = (value: string) => (value ? value.charAt(0).toUpperCase() + value.slice(1) : "");

const step = ref<1 | 2>(1);
const pending = ref(false);

const fullName = [formatName(emailFirstName), emailLastName.map(formatName).join(" ")].filter(Boolean).join(" ");
const me = reactive({ name: fullName });
const defaultOrganizationName = `${fullName} Organizasyonu`.trim();

const organization = reactive({
  name: defaultOrganizationName,
  logoFile: null as File | null,
  logoPreview: "",
});

const invites = ref([{ firstName: "", lastName: "", email: "" }]);

const inviteRows = computed(() =>
  invites.value
    .map((invite) => ({
      firstName: invite.firstName.trim(),
      lastName: invite.lastName.trim(),
      email: invite.email.trim(),
    }))
    .filter((invite) => invite.firstName || invite.lastName || invite.email),
);

const owner = computed(() => {
  const [firstName = "", ...lastName] = me.name.trim().split(/\s+/).filter(Boolean);
  return { firstName, lastName: lastName.join(" ") || firstName };
});
const canContinue = computed(() => Boolean(organization.name.trim() && owner.value.firstName));
const canSubmit = computed(() => canContinue.value && !inviteRows.value.some((invite) => !invite.firstName || !invite.lastName || !invite.email) && !pending.value);

const setLogo = (file: File | null) => {
  if (organization.logoPreview) URL.revokeObjectURL(organization.logoPreview);
  organization.logoFile = file;
  organization.logoPreview = file ? URL.createObjectURL(file) : "";
};

const submit = async () => {
  if (!canSubmit.value) return;

  pending.value = true;

  try {
    const { firstName, lastName } = owner.value;
    const name = organization.name.trim();

    const result = await requestFetch<{ orgId: string }>("/api/onboarding/complete", {
      method: "POST",
      body: { firstName, lastName, organizationName: name, users: inviteRows.value },
    });

    await updateMe({ firstName, lastName });
    await updateOrganization({ name, logoPath: organization.logoFile ? await uploadOrgLogo(result.orgId, organization.logoFile) : undefined });
    await supabase.auth.refreshSession();
    await navigateTo("/");
  } catch (error: any) {
    toast.error(error?.data?.statusMessage || error?.message || "Kurulum tamamlanamadi.");
  } finally {
    pending.value = false;
  }
};
</script>

<template>
  <UiAuthLayout>
    <section class="container my-auto h-full w-full px-10 py-10">
      <div class="relative flex size-full flex-col overflow-hidden rounded-3xl bg-white shadow-xl">
        <div class="flex h-[calc(100%-80px)] w-full flex-col pt-12">
          <div class="mx-auto flex w-md flex-col space-y-3 px-12">
            <img src="/logo.svg" alt="Logo" class="flex size-18" />
            <div v-if="step === 1" class="flex w-full flex-col px-3 text-left">
              <div class="mb-6 flex flex-row">
                <div class="flex flex-col">
                  <h1 class="text-3xl font-bold tracking-tight text-balance text-black">Ekibinizin çalışma alanını kişiselleştirin</h1>
                </div>
              </div>
              <div class="mb-8 flex">
                <UiImageUploadField
                  :preview-url="organization.logoPreview"
                  preview-alt="Logo"
                  select-label="Logo seç"
                  remove-label="Logoyu kaldır"
                  @select="setLogo($event)"
                  @remove="setLogo(null)">
                  <template #preview>
                    <UiAvatar :src="organization.logoPreview" :alt="organization.name" size="3xl" class="size-18 shadow-xl" />
                  </template>
                </UiImageUploadField>
              </div>
              <label class="mb-2 px-1 font-medium text-black">Organizasyon Adı</label>
              <input
                v-model="organization.name"
                placeholder="Çalışma alanınızın adı..."
                class="mb-6 w-full rounded-xl border border-black/10 px-4 py-3 transition outline-none focus:border-black/30 focus:shadow-sm" />
              <label class="mb-2 px-1 font-medium text-black">Adınız ve Soyadınız</label>
              <input
                v-model="me.name"
                placeholder="Sizin adınız ve soyadınız..."
                class="w-full rounded-xl border border-black/10 px-4 py-3 transition outline-none focus:border-black/30 focus:shadow-sm" />
            </div>

            <div v-else class="space-y-3">
              <div v-for="(invite, index) in invites" :key="index" class="grid gap-3 rounded-2xl border border-black/10 p-4 md:grid-cols-[1fr_1fr_2fr_auto]">
                <input v-model="invite.firstName" placeholder="Ad" class="rounded-xl border border-black/10 px-4 py-3 outline-none focus:border-black/30" />
                <input v-model="invite.lastName" placeholder="Soyad" class="rounded-xl border border-black/10 px-4 py-3 outline-none focus:border-black/30" />
                <input v-model="invite.email" type="email" placeholder="E-posta" class="rounded-xl border border-black/10 px-4 py-3 outline-none focus:border-black/30" />
                <button type="button" class="rounded-xl border border-black/10 px-3 transition hover:bg-black/5" @click="invites.splice(index, 1)">Sil</button>
              </div>

              <button
                type="button"
                class="rounded-xl border border-black/10 px-4 py-3 transition hover:bg-black/5"
                @click="invites.push({ firstName: '', lastName: '', email: '' })">
                Kullanıcı ekle
              </button>
            </div>
          </div>
        </div>

        <div class="pointer-events-none h-20 w-full">
          <div class="pointer-events-auto relative flex h-full w-full items-center justify-between border-t border-black/6 bg-zinc-50 py-2">
            <button
              type="button"
              class="rounded-xl border border-black/10 px-4 py-3 transition hover:bg-black/5 disabled:opacity-50"
              :disabled="step === 1 || pending"
              @click="step = 1">
              Geri
            </button>

            <button
              v-if="step === 1"
              type="button"
              class="rounded-xl bg-black px-4 py-3 text-white transition hover:bg-black/85 disabled:opacity-50"
              :disabled="pending || !canContinue"
              @click="step = 2">
              Devam
            </button>

            <button v-else type="button" class="rounded-xl bg-black px-4 py-3 text-white transition hover:bg-black/85 disabled:opacity-50" :disabled="!canSubmit" @click="submit">
              {{ pending ? "Kaydediliyor..." : "Kurulumu tamamla" }}
            </button>
          </div>
        </div>
      </div>
    </section>
  </UiAuthLayout>
</template>
