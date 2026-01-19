<script setup lang="ts">
useSeoMeta({ title: "Mesajlar" });

const me = "SEFA";
const peer = "RAYSDESK";

const messages = ref<{ id: string; by: "me" | "other"; text: string; at: string }[]>([
  { id: "1", by: "other", text: "ping", at: "09:12" },
  { id: "2", by: "me", text: "pong", at: "09:12" },
  { id: "3", by: "other", text: "yarın deploy var mı?", at: "09:13" },
  { id: "4", by: "me", text: "dummy verilerle ilerliyoruz 😄", at: "09:13" },
]);

const input = ref("");

const nowHHMM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

const send = () => {
  const text = input.value.trim();
  if (!text) return;

  const at = nowHHMM();
  const push = (by: "me" | "other", text: string) => messages.value.push({ id: crypto.randomUUID(), by, text, at });

  push("me", text);
  input.value = "";
  setTimeout(() => push("other", "ok (dummy)"), 400);
};
</script>

<template>
  <section>
    <div class="overflow-auto px-3 py-3 space-y-2">
      <div v-for="m in messages" :key="m.id" class="text-[12px] leading-5">
        <div class="flex items-start gap-2">
          <span class="text-[10px] text-black/40 w-10 shrink-0">{{ m.at }}</span>

          <span class="text-[10px] uppercase tracking-widest w-16 shrink-0" :class="m.by === 'me' ? 'text-black' : 'text-black/60'">
            {{ m.by === "me" ? me : peer }}
          </span>

          <span class="text-black/80 wrap-break-word whitespace-pre-wrap">{{ m.text }}</span>
        </div>
      </div>
    </div>

    <form class="border-t border-black/10 p-2 flex gap-2 items-center" @submit.prevent="send">
      <span class="text-[12px] text-black/60 px-1 select-none">&gt;</span>
      <input v-model="input" placeholder="mesaj yaz..." class="w-full bg-transparent outline-none text-[12px]" autocomplete="off" />
      <button type="submit" class="px-2 py-1 border border-black/20 rounded-lg hover:bg-black/5 text-[12px]">gönder</button>
    </form>
  </section>
</template>
