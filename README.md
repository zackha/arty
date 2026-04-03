## Database Mode

Tek `.env` dosyasi ile `test` ve `real` veritabani arasinda gecis yapabilirsin.

Ornek:

```env
APP_DB_TARGET="test"

TEST_SUPABASE_URL="https://test-project.supabase.co"
TEST_SUPABASE_KEY="sb_publishable_test_..."
TEST_SUPABASE_SECRET_KEY="sb_secret_test_..."

REAL_SUPABASE_URL="https://real-project.supabase.co"
REAL_SUPABASE_KEY="sb_publishable_real_..."
REAL_SUPABASE_SECRET_KEY="sb_secret_real_..."
```

Kullanim:

- `APP_DB_TARGET="test"` ise proje test veritabanina baglanir.
- `APP_DB_TARGET="real"` ise proje gercek veritabanina baglanir.
- `TEST_*` veya `REAL_*` degerleri yoksa, geriye donuk uyumluluk icin `SUPABASE_URL`, `SUPABASE_KEY`, `SUPABASE_SECRET_KEY` kullanilir.

## Desktop Build

Bu repo artik Electron ile masaustu paketlenebilir.

- Gelistirme: `pnpm desktop:dev`
- macOS Apple Silicon (`.dmg`): `pnpm desktop:dist:mac`
- macOS Apple Silicon signed/notarized aday build: `pnpm desktop:dist:mac:signed`
- macOS Universal (`.dmg`): `pnpm desktop:dist:mac:universal`
- macOS Universal signed/notarized aday build: `pnpm desktop:dist:mac:universal:signed`
- Windows x64 (`.exe` / NSIS): `pnpm desktop:dist:win`
- Tam release akisi: `pnpm release`
- Cikti klasoru: `dist-electron/`

Notlar:

- Desktop paket, Nuxt/Nitro `node-server` ciktisini uygulama icinde lokal olarak ayaga kaldirir.
- Desktop auth deep-link'i icin custom protocol `skarp://confirm` kullanilir.
- Supabase Auth ayarlarinda ek redirect URL olarak `skarp://confirm` tanimlanmali.
- `OPENAI_API_KEY`, `RESEND_API_KEY`, `MAIL_FROM`, `GITHUB_TOKEN` gibi server secret'larini son kullaniciya dagitilan build icine gommek guvenli degildir. Uretim dagitiminda bu endpoint'leri uzak backend'te tutmak daha dogrudur.
- `pnpm release`, yerelde `bumpp`, `electron-builder`, `gh` ve `changelogithub` kullanarak release akisini tek komutta tamamlar.
- Release body, `changelogithub` ile uretilir ve asset'lar ayni release'e yuklenir.
- Release script'i `GITHUB_TOKEN` degerini once ortam degiskenlerinden, yoksa repo kokundeki `.env` dosyasindan okur.

Imzalama / notarization:

- Varsayilan local macOS build unsigned uretilir; bu, sertifika yokken app'in acilabilmesi icin bilinclidir.
- Release icin `SKARP_ENABLE_MAC_SIGNING=1` ile signing modu acilir.
- macOS dagitimi icin Apple Developer ID Application sertifikasi gerekir. `electron-builder` sertifikayi sistem keychain'inden ya da `CSC_LINK` / `CSC_NAME` ile kullanabilir.
- Notarization icin `electron-builder` resmi akisa gore Apple credentials bekler. Desteklenen yollardan biri App Store Connect API key (`APPLE_API_KEY`, `APPLE_API_KEY_ID`, `APPLE_API_ISSUER`), digeri Apple ID tabanli akistir.
- Windows tarafinda imza yoksa SmartScreen uyarisi alinabilir.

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

Kısaca iki ayrı şey temin edeceksin: Apple notarization anahtarları ve Mac imzalama sertifikası. GitHub secret’a koyma kısmı en son adım.

**1. `APPLE_API_KEY`, `APPLE_API_KEY_ID`, `APPLE_API_ISSUER`**
Bunlar notarization için.

Nasıl alırsın:

1. App Store Connect’e gir.
2. `Users and Access` > `Integrations` > `App Store Connect API`.
3. Gerekirse önce API access iste.
4. `Team Keys` altında `Generate API Key` oluştur.
5. İndirilen `.p8` dosyasının içeriğini `APPLE_API_KEY` olarak sakla.
6. Key’in `Key ID` değerini `APPLE_API_KEY_ID` olarak sakla.
7. `Issuer ID` değerini `APPLE_API_ISSUER` olarak sakla.
   Bu son adım Apple UI’ye dayalı bir çıkarım; genelde aynı Integrations ekranında görünür.

Önemli:

- `.p8` dosyası yalnızca bir kez indirilebilir.
- Apple’ın güncel akışında bu API key tarafı App Store Connect API erişimine bağlı. [Apple App Store Connect API](https://developer.apple.com/help/app-store-connect/get-started/app-store-connect-api)

**2. `CSC_LINK` ve `CSC_KEY_PASSWORD`**
Bunlar Mac app signing için.

Nasıl alırsın:

1. Apple Developer hesabında `Certificates, Identifiers & Profiles` > `Certificates`.
2. `+` > `Developer ID` > `Developer ID Application` sertifikası oluştur.
3. Gerekirse önce Mac’te bir CSR oluştur:
   `Keychain Access` > `Certificate Assistant` > `Request a Certificate from a Certificate Authority`.
4. Apple’dan indirdiğin `.cer` dosyasını çift tıklayıp Keychain’e yükle.
5. `Keychain Access` > `My Certificates` içinde bu sertifika ve private key’i birlikte export et.
6. Format olarak `.p12` seç.
7. Export sırasında verdiğin şifre `CSC_KEY_PASSWORD` olacak.
8. `.p12` dosyasını base64’e çevirip sonucu `CSC_LINK` secret’ına koy.

macOS’ta base64 örneği:

```bash
base64 -i DeveloperID.p12 | pbcopy
```

Sonra clipboard’daki değeri `CSC_LINK` secret’ına yapıştırırsın.

Not:

- GitHub-hosted runner kullanıyorsan pratikte `CSC_LINK` daha doğru seçim.
- `CSC_NAME` daha çok sertifika zaten build makinesinin keychain’inde kuruluysa işe yarar. Bu yüzden senin durumda `CSC_LINK + CSC_KEY_PASSWORD` öneririm. Bu öneri çalışma şekline dair bir çıkarım.

**3. GitHub’a secret olarak ekleme**
Repo’da:
`Settings` > `Secrets and variables` > `Actions` > `New repository secret`

Ekleyecen isimler:

- `APPLE_API_KEY`
- `APPLE_API_KEY_ID`
- `APPLE_API_ISSUER`
- `CSC_LINK`
- `CSC_KEY_PASSWORD`

İstersen CLI ile de:

```bash
gh secret set APPLE_API_KEY < AuthKey_XXXXXX.p8
gh secret set APPLE_API_KEY_ID
gh secret set APPLE_API_ISSUER
gh secret set CSC_LINK < cert-base64.txt
gh secret set CSC_KEY_PASSWORD
```

**Sana önerdiğim en net yol**

- Notarization: App Store Connect API key
- Signing: `Developer ID Application` sertifikasını `.p12` export edip `CSC_LINK` olarak kullan

Kaynaklar:

- [Apple App Store Connect API key oluşturma](https://developer.apple.com/help/app-store-connect/get-started/app-store-connect-api)
- [Apple Developer ID sertifikaları](https://developer.apple.com/help/account/create-certificates/create-developer-id-certificates/)
- [Apple CSR oluşturma](https://developer.apple.com/help/account/certificates/create-a-certificate-signing-request/)
- [electron-builder notarization env vars](https://www.electron.build/electron-builder.interface.macconfiguration)
- [GitHub Actions secrets ekleme](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)

İstersen bir sonraki adımda sana bunları tek tek birlikte çıkaralım; önce Apple API key, sonra `.p12`, sonra GitHub secret girişlerini tamamlayalım.
