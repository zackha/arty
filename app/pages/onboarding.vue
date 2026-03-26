<!-- app/pages/onboarding.vue -->
<script setup lang="ts">
const supabase = useSupabaseClient();
const user = useSupabaseUser();
const { updateMe, updateOrganization, updateOrgUser } = useWorkspace();
const { uploadUserAvatar, uploadOrgLogo } = useFileStorage();

/* ---------------- guard ---------------- */
watchEffect(() => {
  if (user.value === undefined) return;
  if (!user.value) return void navigateTo("/login");
  if (user.value.user_metadata?.onboarding_done) return void navigateTo("/");
});

/* ---------------- state ---------------- */
const step = ref<1 | 2 | 3>(1);
const loading = ref(false);
const errorMessage = ref("");

const me = reactive({
  firstName: String(user.value?.user_metadata?.first_name ?? ""),
  lastName: String(user.value?.user_metadata?.last_name ?? ""),
  description: "",
  avatarFile: null as File | null,
  avatarPreview: "",
});

const org = reactive({
  name: "",
  logoFile: null as File | null,
  logoPreview: "",
});

const newInvite = (): OnboardingInvite => ({ firstName: "", lastName: "", email: "", description: "", role: "staff", avatarFile: null, avatarPreview: "" });
const invites = ref<OnboardingInvite[]>([newInvite()]);

/* ---------------- computed ---------------- */
const inviteRows = computed(() =>
  invites.value
    .filter((i) => [i.firstName, i.lastName, i.email].some((v) => v.trim()))
    .map((i) => ({
      firstName: i.firstName.trim(),
      lastName: i.lastName.trim(),
      email: i.email.trim(),
      description: i.description.trim() || undefined,
      role: i.role,
    })),
);

const canStep1 = computed(() => !!(me.firstName.trim() && me.lastName.trim()));
const canStep2 = computed(() => !!org.name.trim());
const hasInvalidInvite = computed(() => inviteRows.value.some((i) => !i.firstName || !i.lastName || !i.email));
const canSubmit = computed(() => canStep1.value && canStep2.value && !hasInvalidInvite.value && !loading.value);

/* ---------------- files ---------------- */
const replacePreview = (currentUrl: string, file: File | null) => {
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  return file ? URL.createObjectURL(file) : "";
};

const setOwnerAvatar = (file: File) => {
  me.avatarFile = file;
  me.avatarPreview = replacePreview(me.avatarPreview, file);
};

const clearOwnerAvatar = () => {
  me.avatarFile = null;
  me.avatarPreview = replacePreview(me.avatarPreview, null);
};

const setOrgLogo = (file: File) => {
  org.logoFile = file;
  org.logoPreview = replacePreview(org.logoPreview, file);
};

const clearOrgLogo = () => {
  org.logoFile = null;
  org.logoPreview = replacePreview(org.logoPreview, null);
};

const setInviteAvatar = (idx: number, file: File) => {
  const inv = invites.value[idx];
  if (!inv) return;
  inv.avatarFile = file;
  inv.avatarPreview = replacePreview(inv.avatarPreview, file);
};

const clearInviteAvatar = (idx: number) => {
  const inv = invites.value[idx];
  if (!inv) return;
  inv.avatarFile = null;
  inv.avatarPreview = replacePreview(inv.avatarPreview, null);
};

onBeforeUnmount(() => {
  if (me.avatarPreview) URL.revokeObjectURL(me.avatarPreview);
  if (org.logoPreview) URL.revokeObjectURL(org.logoPreview);
  for (const invite of invites.value) {
    if (invite.avatarPreview) URL.revokeObjectURL(invite.avatarPreview);
  }
});

/* ---------------- submit ---------------- */
const submit = async () => {
  if (!canSubmit.value) return;

  loading.value = true;
  errorMessage.value = "";

  try {
    const firstName = me.firstName.trim();
    const lastName = me.lastName.trim();
    const description = me.description.trim() || undefined;
    const orgName = org.name.trim();

    const res = await $fetch<{ orgId: string; ownerUserId: string; createdUsers: OnboardingCreatedUser[] }>("/api/onboarding/complete", {
      method: "POST",
      body: { firstName, lastName, description, organizationName: orgName, users: inviteRows.value },
    });

    // owner avatar + org logo ✅ paralel
    await Promise.all([
      me.avatarFile
        ? (async () => {
            const avatarPath = await uploadUserAvatar(res.orgId, res.ownerUserId, me.avatarFile!);
            await updateMe({ firstName, lastName, description, avatarPath });
          })()
        : updateMe({ firstName, lastName, description }),

      org.logoFile
        ? (async () => {
            const logoPath = await uploadOrgLogo(res.orgId, org.logoFile!);
            await updateOrganization({ name: orgName, logoPath });
          })()
        : updateOrganization({ name: orgName }),
    ]);

    // invite avatars ✅ paralel
    const createdByEmail = new Map((res.createdUsers || []).map((u) => [u.email.toLowerCase(), u]));

    await Promise.all(
      invites.value.map(async (inv) => {
        if (!inv.avatarFile) return;
        const created = createdByEmail.get(inv.email.trim().toLowerCase());
        if (!created) return;

        const avatarPath = await uploadUserAvatar(res.orgId, created.auth_user_id, inv.avatarFile);

        await updateOrgUser(created.auth_user_id, {
          firstName: created.first_name,
          lastName: created.last_name,
          role: created.role,
          email: created.email,
          description: created.description ?? undefined,
          avatarPath,
        });
      }),
    );

    await supabase.auth.refreshSession();
    await navigateTo("/");
  } catch (e: any) {
    errorMessage.value = e?.data?.statusMessage || e?.message || "Onboarding tamamlanamadı.";
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <Auth>
    <section class="w-full max-w-2xl space-y-4 rounded-xl border border-black/15 p-4">
      <div class="space-y-1">
        <h1 class="text-xl">Onboarding</h1>
        <p class="text-black/50">3 adımda hesabını tamamla.</p>
      </div>

      <div class="grid grid-cols-3 gap-2">
        <div class="rounded border px-2 py-1 text-center" :class="step >= 1 ? 'border-red-600 bg-red-50 text-red-600' : 'border-black/10 text-black/40'">1. Profil</div>
        <div class="rounded border px-2 py-1 text-center" :class="step >= 2 ? 'border-red-600 bg-red-50 text-red-600' : 'border-black/10 text-black/40'">2. Organizasyon</div>
        <div class="rounded border px-2 py-1 text-center" :class="step >= 3 ? 'border-red-600 bg-red-50 text-red-600' : 'border-black/10 text-black/40'">3. Kullanıcılar</div>
      </div>

      <div v-if="step === 1" class="space-y-2">
        <input v-model="me.firstName" placeholder="Ad" class="w-full border border-black/20 px-3 py-2 outline-none" />
        <input v-model="me.lastName" placeholder="Soyad" class="w-full border border-black/20 px-3 py-2 outline-none" />
        <input v-model="me.description" placeholder="Açıklama" class="w-full border border-black/20 px-3 py-2 outline-none" />

        <AppImageUploadField
          :preview-url="me.avatarPreview"
          preview-alt="Avatar"
          select-label="Avatar sec"
          remove-label="Avatari kaldir"
          @select="setOwnerAvatar"
          @remove="clearOwnerAvatar" />
      </div>

      <div v-else-if="step === 2" class="space-y-2">
        <input v-model="org.name" placeholder="Organizasyon adı" class="w-full border border-black/20 px-3 py-2 outline-none" />

        <AppImageUploadField :preview-url="org.logoPreview" preview-alt="Logo" select-label="Logo sec" remove-label="Logoyu kaldir" @select="setOrgLogo" @remove="clearOrgLogo" />
      </div>

      <div v-else class="space-y-2">
        <div v-for="(invite, i) in invites" :key="i" class="space-y-2 rounded border border-black/10 p-2">
          <div class="grid gap-2 md:grid-cols-5">
            <input v-model="invite.firstName" placeholder="Ad" class="border border-black/20 px-3 py-2 outline-none md:col-span-1" />
            <input v-model="invite.lastName" placeholder="Soyad" class="border border-black/20 px-3 py-2 outline-none md:col-span-1" />
            <input v-model="invite.email" type="email" placeholder="Email" class="border border-black/20 px-3 py-2 outline-none md:col-span-2" />

            <div class="flex gap-2 md:col-span-1">
              <select v-model="invite.role" class="w-full border border-black/20 px-3 py-2 outline-none">
                <option value="staff">staff</option>
                <option value="manager">manager</option>
              </select>
              <button type="button" class="cursor-pointer border border-black/20 px-2 hover:bg-black/5" @click="invites.splice(i, 1)">Sil</button>
            </div>
          </div>

          <input v-model="invite.description" placeholder="Açıklama" class="w-full border border-black/20 px-3 py-2 outline-none" />

          <AppImageUploadField
            :preview-url="invite.avatarPreview"
            preview-alt="Avatar"
            select-label="Avatar sec"
            remove-label="Avatari kaldir"
            @select="setInviteAvatar(i, $event)"
            @remove="clearInviteAvatar(i)" />
        </div>

        <button type="button" class="cursor-pointer border border-black/20 px-2 py-1 hover:bg-black/5" @click="invites.push(newInvite())">Kullanıcı satırı ekle</button>
      </div>

      <p v-if="errorMessage" class="text-red-600">{{ errorMessage }}</p>

      <div class="flex items-center justify-between pt-1">
        <button
          type="button"
          class="cursor-pointer border border-black/20 px-3 py-2 hover:bg-black/5 disabled:opacity-50"
          :disabled="step === 1 || loading"
          @click="step = (step - 1) as 1 | 2 | 3">
          Geri
        </button>

        <button
          v-if="step < 3"
          type="button"
          class="cursor-pointer bg-red-600 px-3 py-2 text-white hover:bg-red-500 disabled:opacity-50"
          :disabled="(step === 1 && !canStep1) || (step === 2 && !canStep2) || loading"
          @click="step = (step + 1) as 1 | 2 | 3">
          Devam
        </button>

        <button v-else type="button" class="cursor-pointer bg-red-600 px-3 py-2 text-white hover:bg-red-500 disabled:opacity-50" :disabled="!canSubmit" @click="submit">
          {{ loading ? "Kaydediliyor..." : "Onboarding'i Tamamla" }}
        </button>
      </div>
    </section>
  </Auth>
</template>
