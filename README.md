supabase gen types typescript \
 --project-id xfkrdceircebpvdjeghn \
 --schema public > app/types/database.types.ts

## Talep Mail Alıcı Kuralları

`Sorumlu`, ilgili kullanıcının dahil olduğu takımların sorumlularını ifade eder.

| Olay              | Ana alıcılar                                                                                                                                          |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Talep oluşturuldu | Yeni assignee + assignee'nin sorumluları + talebi oluşturan kişinin sorumluları                                                                       |
| Yorum eklendi     | Talebi oluşturan kişi + oluşturan kişinin sorumluları + mevcut assignee + assignee'nin sorumluları                                                    |
| Durum değişti     | Talebi oluşturan kişi + oluşturan kişinin sorumluları + mevcut assignee + assignee'nin sorumluları                                                    |
| Öncelik değişti   | Talebi oluşturan kişi + oluşturan kişinin sorumluları + mevcut assignee + assignee'nin sorumluları                                                    |
| Assignee değişti  | Talebi oluşturan kişi + oluşturan kişinin sorumluları + eski assignee + eski assignee'nin sorumluları + yeni assignee + yeni assignee'nin sorumluları |

Notlar:

- Olayı tetikleyen kullanıcı alıcı listesinden çıkarılır.
- Gönderimden önce tekilleştirme uygulanır; aynı e-posta adresi birden fazla kez eklenmez.

Kısa örnekler:

- Ayşe bir talebi Mehmet'e atayarak oluşturursa mail Mehmet'e, Mehmet'in sorumlularına ve Ayşe'nin dahil olduğu takımların sorumlularına gider.
- Zeynep, Ayşe'nin açtığı ve Mehmet'e atanmış talebe yorum yaparsa mail Ayşe'ye, Ayşe'nin sorumlularına, Mehmet'e ve Mehmet'in sorumlularına gider.
- Mehmet kendi üstündeki talebin durumunu güncellerse mail Mehmet'e gitmez; Ayşe'ye ve ilgili diğer alıcılara gider.
- Bir talep Mehmet'ten Elif'e yeniden atanırsa mail Ayşe'ye, Mehmet'e, Elif'e ve bu kullanıcıların ilgili sorumlularına gider.

## Task / TODO

- [ ] Mesajlaşma
- [ ] Departman ve yetkiler\*
- [ ] Talep sorumlusu
- [ ] Talep takipçileri
- [ ] Talep ek dosya ekleme
- [ ] Talep yorumuna ek dosya ekleme

-neden talep oluşturulamyor? uyarı
-talep modalında kapandığında yazılanlar gitmesin
-CC

pnpm exec sf-symbols-svg \
 --output ./public/icons/sf \
 --icons-list ./scripts/sf-symbols.txt \
 --fonts-dir /Library/Fonts \
 --weight medium
