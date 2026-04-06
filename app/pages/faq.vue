<script setup lang="ts">
useSeoMeta({ title: "Skarp - Sık Sorulan Sorular" });

const highlights = [
  {
    title: "Vizyon",
    body:
      "Skarp'ın vizyonu, şirket içi işleyişte dağınık şekilde ilerleyen iletişim, takip ve koordinasyon süreçlerini tek bir çalışma alanında bir araya getirmektir. Amaç; ekiplerin aynı bilgiye, aynı bağlama ve aynı süreç görünürlüğüne tek yerden ulaşabildiği daha net bir çalışma düzeni oluşturmaktır.",
  },
  {
    title: "Misyon",
    body:
      "Skarp'ın misyonu, kurumların günlük operasyonlarını daha sade, daha görünür ve daha yönetilebilir hale getirmektir. Bunun için iş takibini, ekip içi iletişimi, notları ve ilerleyen dönemde raporlama ile karar destek alanlarını tek ürün içinde toplar.",
  },
];

const faqs = [
  {
    question: "Skarp nedir?",
    answer:
      "Skarp, şirket içi ekiplerin ortak bir çalışma alanında süreç yönetebilmesi için tasarlanmış bir iş platformudur. Talep takibi, ekip içi mesajlaşma, kişisel notlar, ekip yapısı ve bildirim akışlarını tek yerde toplar. Böylece işin kaydı, işin konuşması ve işin takibi birbirinden kopmadan ilerler.",
  },
  {
    question: "Skarp hangi sorunu çözer?",
    answer:
      "Birçok kurumda işler farklı araçlara dağılır. Süreç takibi ayrı yerde, ekip konuşmaları ayrı yerde, notlar ise başka bir yerde tutulur. Bu durum hem görünürlüğü azaltır hem de bilgi kaybına yol açar. Skarp, bu dağınıklığı azaltarak ekiplerin aynı işleri, aynı konuşmaları ve aynı ilerleme durumunu tek merkezden görmesini sağlar.",
  },
  {
    question: "Skarp kimler için uygundur?",
    answer:
      "Skarp, şirket içinde birden fazla kişinin aynı iş akışı üzerinde birlikte çalıştığı ekipler için uygundur. Operasyon, destek, proje, yönetim ve ekip koordinasyonu gerektiren yapılarda yüksek fayda sağlar. Özellikle süreç görünürlüğüne ve düzenli takip yapısına ihtiyaç duyan kurumlar için güçlü bir çözümdür.",
  },
  {
    question: "Skarp günlük kullanımda ne sunar?",
    answer:
      "Skarp bugün talep yönetimi, ekip içi mesajlaşma, kişisel notlar, takım yapısı, dosya ekleri ve bildirim akışlarını tek ürün içinde sunar. Temel yaklaşım; kullanıcıların günlük operasyon için sürekli araç değiştirmek zorunda kalmadığı daha sade bir kullanım deneyimi oluşturmaktır.",
  },
  {
    question: "Talep yönetimi ne işe yarar?",
    answer:
      "Talep yönetimi, işlerin kayıt altına alınmasını ve düzenli şekilde takip edilmesini sağlar. Bir iş oluşturulduktan sonra sorumlu ataması yapılabilir, öncelik belirlenebilir, durum güncellenebilir ve işin geçmişi aynı kayıt altında izlenebilir. Böylece hangi işin açık olduğu, kimde bulunduğu ve hangi aşamaya geldiği net biçimde görülebilir.",
  },
  {
    question: "Mesajlaşma alanı hangi ihtiyacı karşılar?",
    answer:
      "Mesajlaşma alanı, ekip içindeki günlük iletişimi ürünün içinden yürütmek için kullanılır. Kullanıcılar birebir veya küçük grup yapısında konuşmalar yapabilir. Bu sayede süreçten bağımsız, kopuk bir yazışma akışı yerine, iş bağlamına daha yakın ve daha düzenli bir iletişim yapısı oluşur.",
  },
  {
    question: "Notlar alanı ne için kullanılır?",
    answer:
      "Notlar alanı, kullanıcının kendi çalışma düzenini destekleyen kişisel bir alan sunar. Hatırlatmalar, kısa notlar, taslak düşünceler veya kişisel takip maddeleri burada tutulabilir. Böylece kullanıcı hem ekip içinde ortak yürüyen işleri hem de kendi bireysel düzenini aynı ürün içinde yönetebilir.",
  },
  {
    question: "Skarp ekip yapısıyla çalışır mı?",
    answer:
      "Evet. Skarp organizasyon ve takım yapısını destekler. Kullanıcılar bağlı oldukları yapı içinde çalışır ve iş akışları bu yapı üzerinden organize edilir. Bu yaklaşım, görev dağılımını, yetki sınırlarını ve ekip içi sorumluluk düzenini daha anlaşılır hale getirir.",
  },
  {
    question: "Yöneticiler için sağladığı temel fayda nedir?",
    answer:
      "Yöneticiler için en önemli fayda görünürlüktür. Açık işler, bekleyen süreçler, sorumluluk dağılımı ve ekip içi ilerleme daha net takip edilebilir. Bu da günlük koordinasyonu güçlendirir, öncelik belirlemeyi kolaylaştırır ve yönetim tarafında daha sağlıklı karar alınmasına yardımcı olur.",
  },
  {
    question: "Skarp neden tek merkez yaklaşımını benimsiyor?",
    answer:
      "Çünkü şirket içinde verimliliği düşüren en büyük nedenlerden biri bilgi parçalanmasıdır. İşin kaydı bir yerde, konuşması başka yerde, hatırlatma notu başka yerde olduğunda ekipler sürekli bağlam kaybı yaşar. Skarp bu kopukluğu azaltmak için iş takibini ve iletişimi tek çalışma alanında birleştirir.",
  },
  {
    question: "Bildirimler ne sağlar?",
    answer:
      "Bildirimler, süreç içinde gerçekleşen önemli değişikliklerin kullanıcı tarafından zamanında fark edilmesini sağlar. Yeni iş oluşturulması, yorum eklenmesi, durum güncellenmesi veya sorumluluk değişmesi gibi hareketler görünür kalır. Böylece ekip içinde önemli gelişmelerin gözden kaçma ihtimali azalır.",
  },
  {
    question: "Dosya ekleri neden önemlidir?",
    answer:
      "Dosya ekleri, işin yalnızca metinle değil ilgili belge ve destekleyici içeriklerle birlikte takip edilmesini sağlar. Ekran görüntüleri, dosyalar veya süreç için gerekli materyaller iş kaydının parçası olarak tutulabilir. Bu da bilgiye sonradan dönmeyi kolaylaştırır.",
  },
  {
    question: "Skarp sadece mevcut ihtiyaçlara mı odaklanır?",
    answer:
      "Hayır. Skarp'ın bugünkü odağı günlük operasyonu sadeleştirmektir; ancak ürünün yönü bununla sınırlı değildir. Hedef, zaman içinde yöneticiler ve ekipler için daha güçlü planlama, takip, raporlama ve karar destek alanları oluşturmaktır.",
  },
  {
    question: "Yapay zeka ürün içinde nasıl konumlanır?",
    answer:
      "Yapay zeka, ürün içinde kullanıcıyı destekleyen bir verimlilik katmanı olarak konumlanır. Amaç, işi kullanıcı adına karmaşık hale getirmek değil; daha hızlı özet, daha düzenli içerik ve daha anlamlı içgörü sunmaktır. İlerleyen dönemde veri analizi, iş yorumu ve süreç değerlendirmesi gibi alanlarda daha görünür rol üstlenmesi hedeflenmektedir.",
  },
  {
    question: "Raporlama tarafında neler hedefleniyor?",
    answer:
      "Skarp'ın hedefi yalnızca işleri kaydetmek değildir; bu işlerden yönetilebilir çıktı üretmektir. İlerleyen aşamalarda yöneticilerin süreç yoğunluğu, bekleyen işler, iş yükü dağılımı, ekip performansı ve operasyonel görünürlük gibi başlıklarda daha net raporlar görebilmesi planlanmaktadır.",
  },
  {
    question: "Takvim ve termin takibi ürünün parçası olacak mı?",
    answer:
      "Evet. Ürün vizyonunda takvim ve zaman planı önemli bir yer tutar. Hedef; süreçlerin hangi aşamada olduğunu, hedef tarihlerin ne zaman geldiğini ve yaklaşan terminlerin nasıl yönetileceğini daha görünür hale getirmektir. Böylece ekipler yalnızca işi değil, işin zaman boyutunu da aynı yerden izleyebilir.",
  },
  {
    question: "Skarp hangi kullanım yaklaşımını benimser?",
    answer:
      "Skarp, sade ve açık bir kullanım yaklaşımı benimser. Kullanıcının sisteme girdiğinde neyle ilgilenmesi gerektiğini hızlıca anlayabilmesi, hangi işlerin açık olduğunu görebilmesi ve iletişim ile süreci kopmadan takip edebilmesi hedeflenir. Ürün tasarımı bu nedenle gereksiz karmaşadan uzak, net bir iş akışı mantığına dayanır.",
  },
  {
    question: "Skarp büyüyen ekipler için uygun mudur?",
    answer:
      "Evet. Ekip sayısı arttıkça ve süreçler daha fazla kişi arasında paylaşıldıkça görünürlük ihtiyacı da artar. Skarp, bu büyümeyi daha düzenli hale getirmek için tek merkezli bir yapı sunar. Böylece şirket büyürken işlerin takibi daha zor değil, daha yönetilebilir hale gelir.",
  },
  {
    question: "Skarp'ın temel vaadi nedir?",
    answer:
      "Skarp'ın temel vaadi, şirket içi işleyişi daha sade hale getirmektir. Ekiplerin iletişimini, iş takibini ve operasyonel düzenini tek yerde toplayarak kurum içinde daha net, daha kontrollü ve daha sürdürülebilir bir çalışma yapısı oluşturmayı hedefler.",
  },
];
</script>

<template>
  <main class="mx-auto max-w-3xl px-6 py-16">
    <header class="mb-10" data-reveal>
      <NuxtLink to="/" class="text-black/50 hover:text-black">Ana sayfa</NuxtLink>
      <h1 class="mt-3 text-2xl font-bold">Sık Sorulan Sorular</h1>
      <p class="mt-1 text-black/45">Skarp'ın amacı, kullanım yaklaşımı ve ürün yönü hakkında temel bilgiler</p>
    </header>

    <section class="mb-12 space-y-8">
      <article v-for="item in highlights" :key="item.title" data-reveal>
        <h2 class="font-semibold">{{ item.title }}</h2>
        <p class="mt-3 text-black/65">{{ item.body }}</p>
      </article>
    </section>

    <section class="space-y-10">
      <article v-for="item in faqs" :key="item.question" data-reveal>
        <h2 class="font-semibold">{{ item.question }}</h2>
        <p class="mt-3 text-black/65">{{ item.answer }}</p>
      </article>
    </section>
  </main>
</template>
