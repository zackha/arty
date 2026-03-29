supabase gen types typescript \
 --project-id xfkrdceircebpvdjeghn \
 --schema public > app/types/database.types.ts

## Desktop Build

Bu repo artik Electron ile masaustu paketlenebilir.

- Gelistirme: `pnpm desktop:dev`
- macOS Apple Silicon (`.dmg`): `pnpm desktop:dist:mac`
- macOS Apple Silicon signed/notarized aday build: `pnpm desktop:dist:mac:signed`
- macOS Universal (`.dmg`): `pnpm desktop:dist:mac:universal`
- macOS Universal signed/notarized aday build: `pnpm desktop:dist:mac:universal:signed`
- Windows x64 (`.exe` / NSIS): `pnpm desktop:dist:win`
- Cikti klasoru: `dist-electron/`

Notlar:

- Desktop paket, Nuxt/Nitro `node-server` ciktisini uygulama icinde lokal olarak ayaga kaldirir.
- Desktop auth deep-link'i icin custom protocol `skarp://confirm` kullanilir.
- Supabase Auth ayarlarinda ek redirect URL olarak `skarp://confirm` tanimlanmali.
- `OPENAI_API_KEY`, `RESEND_API_KEY`, `MAIL_FROM`, `GITHUB_TOKEN` gibi server secret'larini son kullaniciya dagitilan build icine gommek guvenli degildir. Uretim dagitiminda bu endpoint'leri uzak backend'te tutmak daha dogrudur.

Imzalama / notarization:

- Varsayilan local macOS build unsigned uretilir; bu, sertifika yokken app'in acilabilmesi icin bilinclidir.
- Release icin `SKARP_ENABLE_MAC_SIGNING=1` ile signing modu acilir.
- macOS dagitimi icin Apple Developer ID Application sertifikasi gerekir. `electron-builder` sertifikayi sistem keychain'inden ya da `CSC_LINK` / `CSC_NAME` ile kullanabilir.
- Notarization icin `electron-builder` resmi akisa gore Apple credentials bekler. Desteklenen yollardan biri App Store Connect API key (`APPLE_API_KEY`, `APPLE_API_KEY_ID`, `APPLE_API_ISSUER`), digeri Apple ID tabanli akistir.
- Windows tarafinda imza yoksa SmartScreen uyarisi alinabilir.
- GitHub release workflow'u, repo secret'lari tam ise macOS asset'ini signed/notarized olarak uretir.
- Beklenen GitHub secret'lari: `APPLE_API_KEY` (raw `.p8` icerigi), `APPLE_API_KEY_ID`, `APPLE_API_ISSUER` ve signing icin `CSC_NAME` veya `CSC_LINK` + `CSC_KEY_PASSWORD`.
- Bu secret'lar eksikse workflow unsigned macOS `.dmg` yuklemeye devam eder.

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
