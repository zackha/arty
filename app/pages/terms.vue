<script setup lang="ts">
useSeoMeta({
  title: "Kullanım Koşulları | Arty",
  description: "Arty’yi kullanırken geçerli koşullar: hesaplar, kabul edilebilir kullanım, kurumsal veri, fikri mülkiyet ve sorumluluk sınırı.",
});

const sections: [string, string][] = [
  [
    "Kapsam",
    "Bu koşullar, Arty web uygulaması, masaüstü uygulaması ve ilgili hizmetlerin kullanımına ilişkin temel şartları düzenler. Arty’ye erişen veya Arty’yi kullanan herkes bu metni kabul etmiş sayılır.",
  ],
  [
    "Hizmet",
    "Arty; talep yönetimi, ekip içi mesajlaşma, notlar, organizasyon yapısı, dosya ekleri, bildirimler ve operasyonel süreçlerin tek merkezden yönetilmesini sağlayan bir iş uygulamasıdır.",
  ],
  [
    "Hesaplar",
    "Kullanıcılar yalnızca yetkili oldukları hesaplar üzerinden hizmete erişebilir. Hesap bilgilerinin korunması, oturum güvenliği ve erişimlerin doğru yönetimi kullanıcı ve ilgili organizasyonun sorumluluğundadır.",
  ],
  [
    "Kabul Edilebilir Kullanım",
    "Arty hukuka aykırı, yanıltıcı, saldırgan, zararlı veya hizmetin güvenliğini zedeleyecek şekilde kullanılamaz. Yetkisiz erişim denemeleri, sistem bütünlüğünü bozma girişimleri ve altyapıyı kötüye kullanma davranışları yasaktır.",
  ],
  [
    "Kurumsal Veri",
    "Arty üzerinde oluşturulan kayıtlar, mesajlar, notlar, ekler ve benzeri içerikler ilgili kullanıcıların ve bağlı oldukları organizasyonların iş verileri olarak değerlendirilir. Organizasyonlar, kendi kullanıcı erişim politikalarını ve iç kullanım sorumluluklarını yönetir.",
  ],
  [
    "Üçüncü Taraf Hizmetler",
    "Arty; kimlik doğrulama, veri depolama, e-posta, yapay zeka ve dağıtım süreçlerinde üçüncü taraf altyapılardan yararlanabilir. Bu hizmetlerin operasyonel sürekliliği ve kendi kullanım şartları ilgili sağlayıcıların sorumluluğundadır.",
  ],
  [
    "Hizmet Sürekliliği",
    "Arty kesintisiz veya hatasız çalışma garantisi vermez. Bakım, güncelleme, güvenlik önlemleri, üçüncü taraf kesintileri ve teknik nedenlerle hizmette yavaşlama veya geçici erişim sorunları oluşabilir.",
  ],
  [
    "Fikri Mülkiyet",
    "Arty markası, yazılımı, arayüzleri, tasarım dili ve özgün bileşenleri aksi açıkça belirtilmedikçe Arty’ye aittir. Kullanıcılara yalnızca hizmetten yararlanmak için sınırlı ve devredilemez bir kullanım hakkı tanınır.",
  ],
  [
    "Sorumluluk Sınırı",
    "Yürürlükteki hukukun izin verdiği ölçüde Arty; veri kaybı, iş kesintisi, gelir kaybı, dolaylı zararlar veya üçüncü taraf servislerden doğan sonuçlardan sınırsız sorumluluk üstlenmez. Kullanım sonucu doğan operasyonel risklerin makul kısmı kullanıcı ve kurum tarafından taşınır.",
  ],
  [
    "Askıya Alma ve Sonlandırma",
    "Bu koşulların ihlali, güvenlik riski, kötüye kullanım veya hukuki zorunluluk halinde erişim geçici olarak sınırlandırılabilir ya da tamamen sonlandırılabilir.",
  ],
  ["Güncellemeler", "Bu koşullar zaman içinde güncellenebilir. Güncel metin yayımlandığı tarihten itibaren geçerli olur."],
];
</script>

<template>
  <LandingLegal first="Kullanım" second="Koşulları" updated="6 Nisan 2026" :sections="sections" />
</template>
