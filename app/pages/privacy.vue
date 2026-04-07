<script setup lang="ts">
useSeoMeta({ title: "Skarp - Gizlilik Politikası" });

const sections = [
  [
    "1. Genel Yaklaşım",
    "Skarp, hizmetin güvenli ve işlevsel biçimde sunulabilmesi için gerekli olan verileri işler. Yaklaşımımız veri minimizasyonu, erişim kontrolü ve makul güvenlik önlemleri ilkelerine dayanır.",
  ],
  [
    "2. İşlenen Veriler",
    "Hesap bilgileri, kullanıcı profili verileri, organizasyon kayıtları, talepler, yorumlar, mesajlar, notlar, dosya ekleri, erişim kayıtları ve teknik kullanım verileri işlenebilir.",
  ],
  [
    "3. İşleme Amaçları",
    "Bu veriler; kimlik doğrulama, hesap yönetimi, organizasyon içi iş akışlarının yürütülmesi, mesajlaşma, bildirim, hata analizi, performans takibi ve ürün geliştirme amaçlarıyla kullanılabilir.",
  ],
  [
    "4. Üçüncü Taraf Hizmetler",
    "Skarp; altyapı, veri tabanı, kimlik doğrulama, e-posta, yapay zeka ve dağıtım süreçlerinde üçüncü taraf servislerden yararlanabilir. Gerekli veriler yalnızca ilgili hizmetin sunulması için gereken ölçüde işlenir.",
  ],
  [
    "5. Çerezler ve Teknik Kayıtlar",
    "Oturum sürekliliği, güvenlik kontrolleri, performans ölçümü ve temel ürün işlevleri için çerezler, oturum verileri veya teknik günlükler kullanılabilir.",
  ],
  [
    "6. Saklama Süresi",
    "Veriler, hizmetin sunulması için gerekli süre boyunca veya hukuki ve operasyonel gereklilikler çerçevesinde makul sürelerle saklanır. Gereksiz hale gelen veriler silinir ya da erişilemez hale getirilir.",
  ],
  [
    "7. Güvenlik",
    "Yetkisiz erişimi, veri kaybını ve kötüye kullanımı önlemek için teknik ve idari önlemler uygulanır. Bununla birlikte internet üzerinden iletilen hiçbir sistem mutlak güvenlik garantisi vermez.",
  ],
  [
    "8. Organizasyon Erişimi",
    "Skarp organizasyon temelli bir üründür. Bu nedenle ilgili organizasyonun yetkili kullanıcıları kendi çalışma alanları içindeki verilere erişebilir. Kullanıcı yetkilendirmesi ve kurum içi erişim politikaları organizasyon sorumluluğundadır.",
  ],
  [
    "9. Talepler ve Haklar",
    "Uygulanabilir mevzuat kapsamında kullanıcılar kendi verilerine ilişkin erişim, düzeltme, silme veya itiraz taleplerinde bulunabilir. Bu talepler hizmetin yapısı ve hukuki yükümlülükler dikkate alınarak değerlendirilir.",
  ],
  ["10. Güncellemeler", "Bu politika zaman zaman güncellenebilir. Güncel sürüm yayımlandığı tarihten itibaren geçerlidir."],
];
</script>

<template>
  <main class="mx-auto max-w-3xl px-6 py-16">
    <header class="mb-10" data-reveal>
      <NuxtLink to="/" class="text-black/50 hover:text-black">Ana sayfa</NuxtLink>
      <h1 class="mt-3 text-2xl font-bold">Gizlilik Politikası</h1>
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
