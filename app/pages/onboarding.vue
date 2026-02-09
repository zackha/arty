<!-- app/pages/onboarding.vue -->
<script setup lang="ts">
type Role = "staff" | "manager";
type CreatedUser = { auth_user_id: string; email: string; first_name: string; last_name: string; role: Role; description: string | null };
type Invite = { firstName: string; lastName: string; email: string; description: string; role: Role; avatarFile: File | null; avatarPreview: string };

const supabase = useSupabaseClient();
const user = useSupabaseUser();
const { updateMe, updateOrganization, updateOrgUser } = useWorkspace();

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

const newInvite = (): Invite => ({ firstName: "", lastName: "", email: "", description: "", role: "staff", avatarFile: null, avatarPreview: "" });
const invites = ref<Invite[]>([newInvite()]);

/* ---------------- computed ---------------- */
const inviteRows = computed(() =>
  invites.value
    .filter((u) => [u.firstName, u.lastName, u.email].some((v) => v.trim()))
    .map((u) => ({
      firstName: u.firstName.trim(),
      lastName: u.lastName.trim(),
      email: u.email.trim(),
      description: u.description.trim() || undefined,
      role: u.role,
    })),
);

const canStep1 = computed(() => !!(me.firstName.trim() && me.lastName.trim()));
const canStep2 = computed(() => !!org.name.trim());
const hasInvalidInvite = computed(() => inviteRows.value.some((u) => !u.firstName || !u.lastName || !u.email));
const canSubmit = computed(() => canStep1.value && canStep2.value && !hasInvalidInvite.value && !loading.value);

/* ---------------- file helpers ---------------- */
const pickFile = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0] ?? null;
  input.value = "";
  return file;
};

const setOwnerAvatar = (e: Event) => {
  const file = pickFile(e);
  me.avatarFile = file;
  me.avatarPreview = file ? URL.createObjectURL(file) : "";
};

const setOrgLogo = (e: Event) => {
  const file = pickFile(e);
  org.logoFile = file;
  org.logoPreview = file ? URL.createObjectURL(file) : "";
};

const setInviteAvatar = (i: number, e: Event) => {
  const file = pickFile(e);
  const inv = invites.value[i];
  if (!inv) return;
  inv.avatarFile = file;
  inv.avatarPreview = file ? URL.createObjectURL(file) : "";
};

const upload = async (bucket: "user-avatars" | "org-logos", path: string, file: File) => {
  const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true, contentType: file.type });
  if (error) throw error;
  return path;
};

const uploadUserAvatar = (orgId: string, userId: string, file: File) => {
  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  return upload("user-avatars", `${orgId}/${userId}/avatar.${ext}`, file);
};

const uploadOrgLogo = (orgId: string, file: File) => {
  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  return upload("org-logos", `${orgId}/logo.${ext}`, file);
};

/* ---------------- submit ---------------- */
const submit = async () => {
  if (!canSubmit.value) return;
  loading.value = true;
  errorMessage.value = "";

  try {
    const res = await $fetch<{ orgId: string; ownerUserId: string; createdUsers: CreatedUser[] }>("/api/onboarding/complete", {
      method: "POST",
      body: {
        firstName: me.firstName.trim(),
        lastName: me.lastName.trim(),
        description: me.description.trim() || undefined,
        organizationName: org.name.trim(),
        users: inviteRows.value,
      },
    });

    // ✅ owner avatar + org logo paralel
    await Promise.all([
      me.avatarFile
        ? (async () => {
            const avatarPath = await uploadUserAvatar(res.orgId, res.ownerUserId, me.avatarFile!);
            await updateMe({
              firstName: me.firstName.trim(),
              lastName: me.lastName.trim(),
              description: me.description.trim() || undefined,
              avatarPath,
            });
          })()
        : updateMe({
            firstName: me.firstName.trim(),
            lastName: me.lastName.trim(),
            description: me.description.trim() || undefined,
          }),

      org.logoFile
        ? (async () => {
            const logoPath = await uploadOrgLogo(res.orgId, org.logoFile!);
            await updateOrganization({ name: org.name.trim(), logoPath });
          })()
        : updateOrganization({ name: org.name.trim() }),
    ]);

    // invite avatarları ✅ paralel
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
          description: created.description ?? undefined,
          avatarPath,
        });
      }),
    );

    // ✅ admin metadata update sonrası client’ta user_metadata yenilensin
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
  <AuthLayout>
    <section class="w-full max-w-2xl border border-black/15 rounded-xl p-4 space-y-4">
      <div class="space-y-1">
        <h1 class="text-xl">Onboarding</h1>
        <p class="text-xs text-black/50">3 adımda hesabını tamamla.</p>
      </div>

      <div class="grid grid-cols-3 gap-2 text-[11px]">
        <div class="rounded border px-2 py-1 text-center" :class="step >= 1 ? 'border-red-600 text-red-600 bg-red-50' : 'border-black/10 text-black/40'">1. Profil</div>
        <div class="rounded border px-2 py-1 text-center" :class="step >= 2 ? 'border-red-600 text-red-600 bg-red-50' : 'border-black/10 text-black/40'">2. Organizasyon</div>
        <div class="rounded border px-2 py-1 text-center" :class="step >= 3 ? 'border-red-600 text-red-600 bg-red-50' : 'border-black/10 text-black/40'">3. Kullanıcılar</div>
      </div>

      <div v-if="step === 1" class="space-y-2">
        <input v-model="me.firstName" placeholder="Ad" class="w-full border border-black/20 px-3 py-2 outline-none" />
        <input v-model="me.lastName" placeholder="Soyad" class="w-full border border-black/20 px-3 py-2 outline-none" />
        <input v-model="me.description" placeholder="Açıklama" class="w-full border border-black/20 px-3 py-2 outline-none" />
        <div class="flex items-center gap-2">
          <input type="file" accept="image/*" class="w-full border border-black/20 px-3 py-2 outline-none" @change="setOwnerAvatar" />
          <button
            v-if="me.avatarFile"
            type="button"
            class="border border-black/20 px-2 py-2 cursor-pointer hover:bg-black/5"
            @click="
              me.avatarFile = null;
              me.avatarPreview = '';
            "
          >
            Sil
          </button>
        </div>
        <img v-if="me.avatarPreview" :src="me.avatarPreview" alt="Avatar" class="h-12 w-12 border border-black/10 object-cover" />
      </div>

      <div v-else-if="step === 2" class="space-y-2">
        <input v-model="org.name" placeholder="Organizasyon adı" class="w-full border border-black/20 px-3 py-2 outline-none" />
        <div class="flex items-center gap-2">
          <input type="file" accept="image/*" class="w-full border border-black/20 px-3 py-2 outline-none" @change="setOrgLogo" />
          <button
            v-if="org.logoFile"
            type="button"
            class="border border-black/20 px-2 py-2 cursor-pointer hover:bg-black/5"
            @click="
              org.logoFile = null;
              org.logoPreview = '';
            "
          >
            Sil
          </button>
        </div>
        <img v-if="org.logoPreview" :src="org.logoPreview" alt="Logo" class="h-12 w-12 border border-black/10 object-cover" />
      </div>

      <div v-else class="space-y-2">
        <div v-for="(invite, i) in invites" :key="i" class="space-y-2 border border-black/10 rounded p-2">
          <div class="grid md:grid-cols-5 gap-2">
            <input v-model="invite.firstName" placeholder="Ad" class="border border-black/20 px-3 py-2 outline-none md:col-span-1" />
            <input v-model="invite.lastName" placeholder="Soyad" class="border border-black/20 px-3 py-2 outline-none md:col-span-1" />
            <input v-model="invite.email" type="email" placeholder="Email" class="border border-black/20 px-3 py-2 outline-none md:col-span-2" />
            <div class="flex gap-2 md:col-span-1">
              <select v-model="invite.role" class="w-full border border-black/20 px-3 py-2 outline-none">
                <option value="staff">staff</option>
                <option value="manager">manager</option>
              </select>
              <button type="button" class="border border-black/20 px-2 hover:bg-black/5 cursor-pointer" @click="invites.splice(i, 1)">Sil</button>
            </div>
          </div>

          <input v-model="invite.description" placeholder="Açıklama" class="w-full border border-black/20 px-3 py-2 outline-none" />

          <div class="flex items-center gap-2">
            <input type="file" accept="image/*" class="w-full border border-black/20 px-3 py-2 outline-none" @change="setInviteAvatar(i, $event)" />
            <button
              v-if="invite.avatarFile"
              type="button"
              class="border border-black/20 px-2 py-2 cursor-pointer hover:bg-black/5"
              @click="
                invite.avatarFile = null;
                invite.avatarPreview = '';
              "
            >
              Sil
            </button>
          </div>
          <img v-if="invite.avatarPreview" :src="invite.avatarPreview" alt="Avatar" class="h-10 w-10 border border-black/10 object-cover" />
        </div>

        <button type="button" class="border border-black/20 px-2 py-1 hover:bg-black/5 cursor-pointer" @click="invites.push(newInvite())">Kullanıcı satırı ekle</button>
      </div>

      <p v-if="errorMessage" class="text-sm text-red-600">{{ errorMessage }}</p>

      <div class="flex items-center justify-between pt-1">
        <button
          type="button"
          class="px-3 py-2 border border-black/20 hover:bg-black/5 disabled:opacity-50 cursor-pointer"
          :disabled="step === 1 || loading"
          @click="step = (step - 1) as 1 | 2 | 3"
        >
          Geri
        </button>

        <button
          v-if="step < 3"
          type="button"
          class="px-3 py-2 bg-red-600 text-white hover:bg-red-500 disabled:opacity-50 cursor-pointer"
          :disabled="(step === 1 && !canStep1) || (step === 2 && !canStep2) || loading"
          @click="step = (step + 1) as 1 | 2 | 3"
        >
          Devam
        </button>

        <button v-else type="button" class="px-3 py-2 bg-red-600 text-white hover:bg-red-500 disabled:opacity-50 cursor-pointer" :disabled="!canSubmit" @click="submit">
          {{ loading ? "Kaydediliyor..." : "Onboarding'i Tamamla" }}
        </button>
      </div>
    </section>
  </AuthLayout>
</template>
