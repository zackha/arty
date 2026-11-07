<script setup lang="ts">
useSeoMeta({
  title: "Gizlilik Politikası | Arty",
  description: "Arty’nin hangi verileri hangi amaçla işlediği, nasıl koruduğu, ne kadar sakladığı ve verilerinizle ilgili haklarınızı nasıl kullanacağınız.",
});

const sections: [string, string][] = [
  [
    "Genel Yaklaşım",
    "Arty, hizmetin güvenli ve işlevsel biçimde sunulabilmesi için gerekli olan verileri işler. Yaklaşımımız veri minimizasyonu, erişim kontrolü ve makul güvenlik önlemleri ilkelerine dayanır.",
  ],
  [
    "İşlenen Veriler",
    "Hesap bilgileri, kullanıcı profili verileri, organizasyon kayıtları, talepler, yorumlar, mesajlar, notlar, dosya ekleri, erişim kayıtları ve teknik kullanım verileri işlenebilir.",
  ],
  [
    "İşleme Amaçları",
    "Bu veriler; kimlik doğrulama, hesap yönetimi, organizasyon içi iş akışlarının yürütülmesi, mesajlaşma, bildirim, hata analizi, performans takibi ve ürün geliştirme amaçlarıyla kullanılabilir.",
  ],
  [
    "Üçüncü Taraf Hizmetler",
    "Arty; altyapı, veri tabanı, kimlik doğrulama, e-posta, yapay zeka ve dağıtım süreçlerinde üçüncü taraf servislerden yararlanabilir. Gerekli veriler yalnızca ilgili hizmetin sunulması için gereken ölçüde işlenir.",
  ],
  [
    "Çerezler ve Teknik Kayıtlar",
    "Oturum sürekliliği, güvenlik kontrolleri, performans ölçümü ve temel ürün işlevleri için çerezler, oturum verileri veya teknik günlükler kullanılabilir.",
  ],
  [
    "Saklama Süresi",
    "Veriler, hizmetin sunulması için gerekli süre boyunca veya hukuki ve operasyonel gereklilikler çerçevesinde makul sürelerle saklanır. Gereksiz hale gelen veriler silinir ya da erişilemez hale getirilir.",
  ],
  [
    "Güvenlik",
    "Yetkisiz erişimi, veri kaybını ve kötüye kullanımı önlemek için teknik ve idari önlemler uygulanır. Bununla birlikte internet üzerinden iletilen hiçbir sistem mutlak güvenlik garantisi vermez.",
  ],
  [
    "Organizasyon Erişimi",
    "Arty organizasyon temelli bir üründür. Bu nedenle ilgili organizasyonun yetkili kullanıcıları kendi çalışma alanları içindeki verilere erişebilir. Kullanıcı yetkilendirmesi ve kurum içi erişim politikaları organizasyon sorumluluğundadır.",
  ],
  [
    "Talepler ve Haklar",
    "Uygulanabilir mevzuat kapsamında kullanıcılar kendi verilerine ilişkin erişim, düzeltme, silme veya itiraz taleplerinde bulunabilir. Bu talepler hizmetin yapısı ve hukuki yükümlülükler dikkate alınarak değerlendirilir.",
  ],
  ["Güncellemeler", "Bu politika zaman zaman güncellenebilir. Güncel sürüm yayımlandığı tarihten itibaren geçerlidir."],
];
</script>

<template>
  <LandingLegal first="Gizlilik" second="Politikası" updated="6 Nisan 2026" :sections="sections" />
</template>
