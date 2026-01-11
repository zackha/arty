<script setup lang="ts">
const supabase = useSupabaseClient();

const email = ref("");
const sent = ref(false);
const err = ref("");

const send = async () => {
  err.value = "";
  const { error } = await supabase.auth.signInWithOtp({
    email: email.value,
    options: { emailRedirectTo: `${location.origin}/confirm` },
  });
  if (error) err.value = error.message;
  else sent.value = true;
};
</script>

<template>
  <div class="min-h-screen flex items-center justify-center p-6">
    <div class="w-full max-w-md border border-black/10 rounded-2xl p-6 flex flex-col gap-4">
      <div>
        <h1 class="text-xl font-semibold">Giriş</h1>
        <p class="text-sm opacity-70">Emailine magic link göndereceğiz.</p>
      </div>

      <input v-model="email" type="email" placeholder="you@example.com" class="border border-black/15 rounded-xl px-3 py-2" />

      <button class="border border-black rounded-xl px-3 py-2 font-medium" :disabled="!email" @click="send">Magic link gönder</button>

      <p v-if="sent" class="text-sm">Link gönderildi. Mailini kontrol et.</p>
      <p v-if="err" class="text-sm text-red-600">{{ err }}</p>

      <div class="flex justify-between text-sm">
        <NuxtLink to="/" class="underline opacity-80">Geri</NuxtLink>
        <NuxtLink to="/register" class="underline opacity-80">Kayıt ol</NuxtLink>
      </div>
    </div>
  </div>
</template>
