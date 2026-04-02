<script setup lang="ts">
import { toast } from "vue-sonner";

useSeoMeta({ title: "Skarp" });
definePageMeta({ middleware: "auth" });

const supabase = useSupabaseClient();
const requestFetch = useRequestFetch();
const { signOut } = useAuth();
const { updateMe, updateOrganization, updateOrgUser } = useWorkspace();
const { uploadUserAvatar, uploadOrgLogo } = useFileStorage();

const authUser = (await supabase.auth.getUser()).data.user;
const initialName = (String(authUser?.email ?? "").split("@")[0] || "").replace(/[._-]+/g, " ").trim();
const authEmail = String(authUser?.email ?? "").trim();

const state = reactive({
  step: 1 as 1 | 2,
  pending: false,
  deleting: false,
  name: initialName,
  organizationName: `${initialName} Organizasyonu`.trim(),
  logoFile: null as File | null,
  logoPreview: "",
  avatarFile: null as File | null,
  avatarPreview: "",
  inviteEmail: "",
  inviteRole: "staff" as AppRole,
  invites: [] as OnboardingInvite[],
});

const splitFullName = (value: string) => {
  const [firstName = "", ...rest] = value.trim().split(/\s+/).filter(Boolean);

  return {
    firstName,
    lastName: rest.join(" ") || firstName,
  };
};

const splitName = computed(() => splitFullName(state.name));

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isValidEmail = (email: string) => emailPattern.test(email.trim());

const canAddInvite = computed(() => isValidEmail(state.inviteEmail));

const busy = computed(() => state.pending || state.deleting);

const canSubmit = computed(
  () =>
    Boolean(state.organizationName.trim() && state.name.trim()) &&
    !busy.value &&
    state.invites.every((invite) => !invite.email.trim() || Boolean(invite.firstName.trim() && isValidEmail(invite.email))),
);

const nextPreview = (file: File | null, current = "") => {
  if (current) URL.revokeObjectURL(current);
  return file ? URL.createObjectURL(file) : "";
};

const inferNameFromEmail = (email: string) => {
  const base = email
    .trim()
    .split("@")[0]
    ?.replace(/[._-]+/g, " ")
    .trim();

  const [firstName = "", ...rest] = (base || "")
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .filter(Boolean);

  return {
    name: [firstName, ...rest].join(" ").trim(),
  };
};

const fillInviteNameFromEmail = (invite: OnboardingInvite) => {
  const { name } = inferNameFromEmail(invite.email);
  if (!invite.firstName.trim()) invite.firstName = name;
  invite.lastName = "";
};

const newInvite = (email = "", role: AppRole = "staff"): OnboardingInvite => ({
  firstName: "",
  lastName: "",
  email,
  description: "",
  role,
  avatarFile: null,
  avatarPreview: "",
});

const updateLogo = (file: File | null) => {
  state.logoFile = file;
  state.logoPreview = nextPreview(file, state.logoPreview);
};

const updateMeAvatar = (file: File | null) => {
  state.avatarFile = file;
  state.avatarPreview = nextPreview(file, state.avatarPreview);
};

const updateInviteAvatar = (invite: OnboardingInvite, file: File | null) => {
  invite.avatarFile = file;
  invite.avatarPreview = nextPreview(file, invite.avatarPreview);
};

const addInvite = () => {
  const email = state.inviteEmail.trim();
  if (!email) return;
  if (!isValidEmail(email)) {
    toast.error("Gecerli bir e-posta adresi girin.");
    return;
  }

  const invite = newInvite(email, state.inviteRole);
  fillInviteNameFromEmail(invite);
  state.invites.push(invite);
  state.inviteEmail = "";
  state.inviteRole = "staff";
};

const deleteAccount = async () => {
  if (busy.value) return;
  if (process.client && !window.confirm("Hesabin kalici olarak silinecek ve cikis yapilacak. Devam etmek istiyor musun?")) return;

  state.deleting = true;

  try {
    await requestFetch("/api/onboarding/delete", { method: "DELETE" });
    await signOut();
    await navigateTo("/login");
  } catch (error: any) {
    toast.error(error?.data?.statusMessage || error?.message || "Hesap silinemedi.");
  } finally {
    state.deleting = false;
  }
};

const submit = async () => {
  const organizationName = state.organizationName.trim();
  if (!splitName.value.firstName || !organizationName) return;
  if (state.step === 1) return void (state.step = 2);

  const { firstName, lastName } = splitName.value;
  const users = state.invites
    .map((invite) => {
      const name = splitFullName(invite.firstName);

      return {
        firstName: name.firstName,
        lastName: name.lastName,
        email: invite.email.trim(),
        description: undefined,
        role: invite.role,
      };
    })
    .filter((invite) => invite.firstName || invite.lastName || invite.email);

  if (users.some((invite) => !invite.firstName || !isValidEmail(invite.email))) {
    toast.error("Tum kullanicilar icin gecerli e-posta adresi girin.");
    return;
  }

  state.pending = true;

  try {
    const result = await requestFetch<{ orgId: string; ownerUserId: string; createdUsers: OnboardingCreatedUser[] }>("/api/onboarding/complete", {
      method: "POST",
      body: { firstName, lastName, organizationName, users },
    });

    const avatarPath = state.avatarFile ? await uploadUserAvatar(result.orgId, result.ownerUserId, state.avatarFile) : undefined;
    await updateMe({ firstName, lastName, avatarPath });
    await updateOrganization({ name: organizationName, logoPath: state.logoFile ? await uploadOrgLogo(result.orgId, state.logoFile) : undefined });

    const createdByEmail = new Map(result.createdUsers.map((user) => [user.email.toLowerCase(), user]));

    for (const invite of state.invites) {
      if (!invite.avatarFile) continue;
      const created = createdByEmail.get(invite.email.trim().toLowerCase());
      if (!created) continue;

      const inviteAvatarPath = await uploadUserAvatar(result.orgId, created.auth_user_id, invite.avatarFile);

      await updateOrgUser(created.auth_user_id, {
        firstName: created.first_name,
        lastName: created.last_name,
        email: created.email,
        role: created.role,
        description: created.description ?? undefined,
        avatarPath: inviteAvatarPath,
      });
    }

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

          <div :class="state.step === 1 ? 'mx-auto w-full max-w-md' : 'mx-auto w-full max-w-5xl'">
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

            <div v-else class="mt-8 space-y-4">
              <div class="grid gap-3 rounded-2xl border border-black/10 bg-zinc-50 p-4 sm:grid-cols-[minmax(0,1.4fr)_220px_120px]">
                <input
                  v-model="state.inviteEmail"
                  type="email"
                  maxlength="255"
                  placeholder="E-posta adresi"
                  class="h-14 min-w-0 rounded-xl border border-black/10 bg-white px-5 text-[15px] text-zinc-900 transition outline-none focus:border-black/25 focus:shadow-sm" />
                <select v-model="state.inviteRole" class="h-14 rounded-xl border border-black/10 bg-white px-5 text-[15px] text-zinc-900 outline-none focus:border-black/25">
                  <option value="staff">Üye</option>
                  <option value="manager">Admin</option>
                </select>
                <button
                  type="button"
                  class="h-14 rounded-xl bg-black px-5 font-medium text-white transition hover:bg-black/85 disabled:opacity-50"
                  :disabled="busy || !canAddInvite"
                  @click="addInvite">
                  Ekle
                </button>
              </div>

              <div class="rounded-2xl border border-black/10 p-4">
                <div class="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <UiImageUploadField
                    :preview-url="state.avatarPreview"
                    preview-alt="Profil avatarı"
                    select-label="Avatar seç"
                    remove-label="Avatarı kaldır"
                    @select="updateMeAvatar"
                    @remove="updateMeAvatar(null)">
                    <template #preview>
                      <UiAvatar :src="state.avatarPreview" :name="state.name || authEmail" size="3xl" class="size-20" />
                    </template>
                  </UiImageUploadField>

                  <div class="grid flex-1 gap-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1.5fr)_140px]">
                    <div class="space-y-1">
                      <p class="text-xs font-medium tracking-[0.12em] text-zinc-400 uppercase">Ad Soyad</p>
                      <p class="text-base font-medium text-zinc-950">{{ state.name.trim() || "-" }}</p>
                    </div>
                    <div class="space-y-1">
                      <p class="text-xs font-medium tracking-[0.12em] text-zinc-400 uppercase">E-posta</p>
                      <p class="text-base font-medium break-all text-zinc-950">{{ authEmail || "-" }}</p>
                    </div>
                    <div class="space-y-1">
                      <p class="text-xs font-medium tracking-[0.12em] text-zinc-400 uppercase">Rol</p>
                      <p class="text-base font-semibold text-zinc-950">Admin</p>
                    </div>
                  </div>
                </div>
              </div>

              <div v-if="!state.invites.length" class="rounded-2xl border border-dashed border-black/10 px-4 py-6 text-center text-sm text-zinc-500">
                Henüz kullanıcı eklenmedi.
              </div>

              <div v-for="(invite, index) in state.invites" :key="index" class="rounded-2xl border border-black/10 p-4">
                <div class="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <UiImageUploadField
                    :preview-url="invite.avatarPreview"
                    preview-alt="Kullanıcı avatarı"
                    select-label="Avatar seç"
                    remove-label="Avatarı kaldır"
                    @select="updateInviteAvatar(invite, $event)"
                    @remove="updateInviteAvatar(invite, null)">
                    <template #preview>
                      <UiAvatar :src="invite.avatarPreview" :name="invite.firstName.trim() || invite.email" size="3xl" class="size-20" />
                    </template>
                  </UiImageUploadField>

                  <div class="grid flex-1 gap-3 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1.5fr)_160px_96px]">
                    <input
                      v-model="invite.firstName"
                      maxlength="100"
                      placeholder="Ad soyad"
                      class="h-14 min-w-0 rounded-xl border border-black/10 bg-white px-5 text-[15px] text-zinc-900 transition outline-none focus:border-black/25 focus:shadow-sm" />
                    <input
                      v-model="invite.email"
                      type="email"
                      maxlength="255"
                      placeholder="E-posta"
                      @blur="fillInviteNameFromEmail(invite)"
                      class="h-14 min-w-0 rounded-xl border border-black/10 bg-white px-5 text-[15px] text-zinc-900 transition outline-none focus:border-black/25 focus:shadow-sm" />
                    <select v-model="invite.role" class="h-14 rounded-xl border border-black/10 bg-white px-5 text-[15px] text-zinc-900 outline-none focus:border-black/25">
                      <option value="staff">Üye</option>
                      <option value="manager">Admin</option>
                    </select>
                    <button
                      type="button"
                      class="h-14 rounded-xl border border-black/10 px-4 font-medium text-zinc-700 transition hover:bg-black/5 disabled:opacity-50"
                      :disabled="busy"
                      @click="state.invites.splice(index, 1)">
                      Sil
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-3 border-t border-black/6 bg-zinc-50 px-6 py-4 sm:px-8">
          <div class="flex-1">
            <button
              type="button"
              class="h-12 rounded-xl border border-black/10 px-4 font-medium text-zinc-700 transition hover:bg-black/5 disabled:opacity-50"
              :disabled="state.step === 1 || busy"
              @click="state.step = 1">
              Geri
            </button>
          </div>

          <div class="flex justify-center">
            <button
              type="button"
              class="h-12 rounded-xl border border-red-200 bg-red-50 px-4 font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-50"
              :disabled="busy"
              @click="deleteAccount">
              {{ state.deleting ? "Siliniyor..." : "Hesabı sil" }}
            </button>
          </div>

          <div class="flex flex-1 justify-end">
            <button type="submit" class="h-12 rounded-xl bg-black px-5 font-medium text-white transition hover:bg-black/85 disabled:opacity-50" :disabled="!canSubmit">
              {{ state.step === 1 ? "Devam" : state.pending ? "Kaydediliyor..." : "Kurulumu tamamla" }}
            </button>
          </div>
        </div>
      </form>
    </section>
  </UiAuthLayout>
</template>
