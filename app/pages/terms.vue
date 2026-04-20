<script setup lang="ts">
useSeoMeta({ title: "Arty - Kullanım Koşulları" });

const sections = [
  [
    "1. Kapsam",
    "Bu koşullar, Arty web uygulaması, masaüstü uygulaması ve ilgili hizmetlerin kullanımına ilişkin temel şartları düzenler. Arty'ye erişen veya Arty'yi kullanan herkes bu metni kabul etmiş sayılır.",
  ],
  [
    "2. Hizmet",
    "Arty; talep yönetimi, ekip içi mesajlaşma, notlar, organizasyon yapısı, dosya ekleri, bildirimler ve operasyonel süreçlerin tek merkezden yönetilmesini sağlayan bir iş uygulamasıdır.",
  ],
  [
    "3. Hesaplar",
    "Kullanıcılar yalnızca yetkili oldukları hesaplar üzerinden hizmete erişebilir. Hesap bilgilerinin korunması, oturum güvenliği ve erişimlerin doğru yönetimi kullanıcı ve ilgili organizasyonun sorumluluğundadır.",
  ],
  [
    "4. Kabul Edilebilir Kullanım",
    "Arty hukuka aykırı, yanıltıcı, saldırgan, zararlı veya hizmetin güvenliğini zedeleyecek şekilde kullanılamaz. Yetkisiz erişim denemeleri, sistem bütünlüğünü bozma girişimleri ve altyapıyı kötüye kullanma davranışları yasaktır.",
  ],
  [
    "5. Kurumsal Veri",
    "Arty üzerinde oluşturulan kayıtlar, mesajlar, notlar, ekler ve benzeri içerikler ilgili kullanıcıların ve bağlı oldukları organizasyonların iş verileri olarak değerlendirilir. Organizasyonlar, kendi kullanıcı erişim politikalarını ve iç kullanım sorumluluklarını yönetir.",
  ],
  [
    "6. Üçüncü Taraf Hizmetler",
    "Arty; kimlik doğrulama, veri depolama, e-posta, yapay zeka ve dağıtım süreçlerinde üçüncü taraf altyapılardan yararlanabilir. Bu hizmetlerin operasyonel sürekliliği ve kendi kullanım şartları ilgili sağlayıcıların sorumluluğundadır.",
  ],
  [
    "7. Hizmet Sürekliliği",
    "Arty kesintisiz veya hatasız çalışma garantisi vermez. Bakım, güncelleme, güvenlik önlemleri, üçüncü taraf kesintileri ve teknik nedenlerle hizmette yavaşlama veya geçici erişim sorunları oluşabilir.",
  ],
  [
    "8. Fikri Mülkiyet",
    "Arty markası, yazılımı, arayüzleri, tasarım dili ve özgün bileşenleri aksi açıkça belirtilmedikçe Arty'ye aittir. Kullanıcılara yalnızca hizmetten yararlanmak için sınırlı ve devredilemez bir kullanım hakkı tanınır.",
  ],
  [
    "9. Sorumluluk Sınırı",
    "Yürürlükteki hukukun izin verdiği ölçüde Arty; veri kaybı, iş kesintisi, gelir kaybı, dolaylı zararlar veya üçüncü taraf servislerden doğan sonuçlardan sınırsız sorumluluk üstlenmez. Kullanım sonucu doğan operasyonel risklerin makul kısmı kullanıcı ve kurum tarafından taşınır.",
  ],
  [
    "10. Askıya Alma ve Sonlandırma",
    "Bu koşulların ihlali, güvenlik riski, kötüye kullanım veya hukuki zorunluluk halinde erişim geçici olarak sınırlandırılabilir ya da tamamen sonlandırılabilir.",
  ],
  ["11. Güncellemeler", "Bu koşullar zaman içinde güncellenebilir. Güncel metin yayımlandığı tarihten itibaren geçerli olur."],
];
</script>

<template>
  <main class="mx-auto max-w-3xl px-6 py-16">
    <header class="mb-10" data-reveal>
      <NuxtLink to="/" class="text-black/50 hover:text-black">Ana sayfa</NuxtLink>
      <h1 class="mt-3 text-2xl font-bold">Kullanım Koşulları</h1>
      <p class="mt-1 text-black/45">Son güncelleme: 6 Nisan 2026</p>
    </header>

    <div class="space-y-10">
      <article v-for="[title, body] in sections" :key="title" data-reveal>
        <h2 class="font-semibold">{{ title }}</h2>
        <p class="mt-3 text-black/65">{{ body }}</p>
      </article>
    </div>
  </main>
</template>
