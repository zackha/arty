<script setup lang="ts">
useSeoMeta({ title: "Skarp" });
definePageMeta({ middleware: "auth" });

const supabase = useSupabaseClient();
const requestFetch = useRequestFetch();
const { updateMe, updateOrganization, updateOrgUser } = useWorkspace();
const { uploadUserAvatar, uploadOrgLogo } = useFileStorage();

const authUser = (await supabase.auth.getUser()).data.user;

const step = ref<1 | 2 | 3>(1);
const pending = ref(false);
const errorMessage = ref("");

const me = reactive({
  firstName: String(authUser?.user_metadata?.first_name ?? ""),
  lastName: String(authUser?.user_metadata?.last_name ?? ""),
  description: "",
  avatarFile: null as File | null,
  avatarPreview: "",
});

const organization = reactive({
  name: "",
  logoFile: null as File | null,
  logoPreview: "",
});

const newInvite = (): OnboardingInvite => ({
  firstName: "",
  lastName: "",
  email: "",
  description: "",
  role: "staff",
  avatarFile: null,
  avatarPreview: "",
});

const invites = ref<OnboardingInvite[]>([newInvite()]);

const inviteRows = computed(() =>
  invites.value
    .map((invite) => ({
      firstName: invite.firstName.trim(),
      lastName: invite.lastName.trim(),
      email: invite.email.trim(),
      description: invite.description.trim() || undefined,
      role: invite.role,
    }))
    .filter((invite) => invite.firstName || invite.lastName || invite.email),
);

const canStep1 = computed(() => Boolean(me.firstName.trim() && me.lastName.trim()));
const canStep2 = computed(() => Boolean(organization.name.trim()));
const canSubmit = computed(() => canStep1.value && canStep2.value && !inviteRows.value.some((invite) => !invite.firstName || !invite.lastName || !invite.email) && !pending.value);

const preview = (file: File | null, current = "") => {
  if (current) URL.revokeObjectURL(current);
  return file ? URL.createObjectURL(file) : "";
};

const submit = async () => {
  if (!canSubmit.value) return;

  pending.value = true;
  errorMessage.value = "";

  try {
    const firstName = me.firstName.trim();
    const lastName = me.lastName.trim();
    const description = me.description.trim() || undefined;
    const name = organization.name.trim();

    const result = await requestFetch<{ orgId: string; ownerUserId: string; createdUsers: OnboardingCreatedUser[] }>("/api/onboarding/complete", {
      method: "POST",
      body: { firstName, lastName, description, organizationName: name, users: inviteRows.value },
    });

    const avatarPath = me.avatarFile ? await uploadUserAvatar(result.orgId, result.ownerUserId, me.avatarFile) : undefined;
    await updateMe({ firstName, lastName, description, avatarPath });

    const logoPath = organization.logoFile ? await uploadOrgLogo(result.orgId, organization.logoFile) : undefined;
    await updateOrganization({ name, logoPath });

    const createdByEmail = new Map(result.createdUsers.map((user) => [user.email.toLowerCase(), user]));

    for (const invite of invites.value) {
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
    errorMessage.value = error?.data?.statusMessage || error?.message || "Onboarding tamamlanamadi.";
  } finally {
    pending.value = false;
  }
};
</script>

<template>
  <UiAuthLayout>
    <section class="w-full max-w-2xl px-6">
      <div class="space-y-5 rounded-2xl border border-black/10 bg-white p-6 shadow-sm">
        <div class="space-y-1">
          <h1 class="text-xl font-semibold text-black">Onboarding</h1>
          <p class="text-sm text-black/50">3 adimda hesabini tamamla.</p>
        </div>

        <div class="grid grid-cols-3 gap-2 text-sm">
          <div class="rounded-xl border px-3 py-2 text-center" :class="step >= 1 ? 'border-black bg-black text-white' : 'border-black/10 text-black/40'">1. Profil</div>
          <div class="rounded-xl border px-3 py-2 text-center" :class="step >= 2 ? 'border-black bg-black text-white' : 'border-black/10 text-black/40'">2. Organizasyon</div>
          <div class="rounded-xl border px-3 py-2 text-center" :class="step >= 3 ? 'border-black bg-black text-white' : 'border-black/10 text-black/40'">3. Kullanicilar</div>
        </div>

        <div v-if="step === 1" class="space-y-3">
          <input v-model="me.firstName" placeholder="Ad" class="w-full rounded-xl border border-black/10 px-4 py-3 outline-none focus:border-black/30" />
          <input v-model="me.lastName" placeholder="Soyad" class="w-full rounded-xl border border-black/10 px-4 py-3 outline-none focus:border-black/30" />
          <input v-model="me.description" placeholder="Aciklama" class="w-full rounded-xl border border-black/10 px-4 py-3 outline-none focus:border-black/30" />

          <UiImageUploadField
            :preview-url="me.avatarPreview"
            preview-alt="Avatar"
            select-label="Avatar sec"
            remove-label="Avatari kaldir"
            @select="
              me.avatarFile = $event;
              me.avatarPreview = preview($event, me.avatarPreview);
            "
            @remove="
              me.avatarFile = null;
              me.avatarPreview = preview(null, me.avatarPreview);
            " />
        </div>

        <div v-else-if="step === 2" class="space-y-3">
          <input v-model="organization.name" placeholder="Organizasyon adi" class="w-full rounded-xl border border-black/10 px-4 py-3 outline-none focus:border-black/30" />

          <UiImageUploadField
            :preview-url="organization.logoPreview"
            preview-alt="Logo"
            select-label="Logo sec"
            remove-label="Logoyu kaldir"
            @select="
              organization.logoFile = $event;
              organization.logoPreview = preview($event, organization.logoPreview);
            "
            @remove="
              organization.logoFile = null;
              organization.logoPreview = preview(null, organization.logoPreview);
            " />
        </div>

        <div v-else class="space-y-3">
          <div v-for="(invite, index) in invites" :key="index" class="space-y-3 rounded-2xl border border-black/10 p-4">
            <div class="grid gap-3 md:grid-cols-5">
              <input v-model="invite.firstName" placeholder="Ad" class="rounded-xl border border-black/10 px-4 py-3 outline-none focus:border-black/30" />
              <input v-model="invite.lastName" placeholder="Soyad" class="rounded-xl border border-black/10 px-4 py-3 outline-none focus:border-black/30" />
              <input v-model="invite.email" type="email" placeholder="Email" class="rounded-xl border border-black/10 px-4 py-3 outline-none focus:border-black/30 md:col-span-2" />

              <div class="flex gap-2">
                <select v-model="invite.role" class="w-full rounded-xl border border-black/10 px-4 py-3 outline-none focus:border-black/30">
                  <option value="staff">staff</option>
                  <option value="manager">manager</option>
                </select>

                <button type="button" class="rounded-xl border border-black/10 px-3 transition hover:bg-black/5" @click="invites.splice(index, 1)">Sil</button>
              </div>
            </div>

            <input v-model="invite.description" placeholder="Aciklama" class="w-full rounded-xl border border-black/10 px-4 py-3 outline-none focus:border-black/30" />

            <UiImageUploadField
              :preview-url="invite.avatarPreview"
              preview-alt="Avatar"
              select-label="Avatar sec"
              remove-label="Avatari kaldir"
              @select="
                invite.avatarFile = $event;
                invite.avatarPreview = preview($event, invite.avatarPreview);
              "
              @remove="
                invite.avatarFile = null;
                invite.avatarPreview = preview(null, invite.avatarPreview);
              " />
          </div>

          <button type="button" class="rounded-xl border border-black/10 px-4 py-3 transition hover:bg-black/5" @click="invites.push(newInvite())">Kullanici satiri ekle</button>
        </div>

        <p v-if="errorMessage" class="text-sm text-red-600">{{ errorMessage }}</p>

        <div class="flex items-center justify-between gap-3 pt-1">
          <button type="button" class="rounded-xl border border-black/10 px-4 py-3 transition hover:bg-black/5 disabled:opacity-50" :disabled="step === 1 || pending" @click="step = (step - 1) as 1 | 2 | 3">
            Geri
          </button>

          <button
            v-if="step < 3"
            type="button"
            class="rounded-xl bg-black px-4 py-3 text-white transition hover:bg-black/85 disabled:opacity-50"
            :disabled="pending || (step === 1 ? !canStep1 : !canStep2)"
            @click="step = (step + 1) as 1 | 2 | 3">
            Devam
          </button>

          <button v-else type="button" class="rounded-xl bg-black px-4 py-3 text-white transition hover:bg-black/85 disabled:opacity-50" :disabled="!canSubmit" @click="submit">
            {{ pending ? "Kaydediliyor..." : "Onboarding'i tamamla" }}
          </button>
        </div>
      </div>
    </section>
  </UiAuthLayout>
</template>
