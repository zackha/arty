// Writes Supabase's auth emails from the same layout as the app's own (server/lib/mail.ts). Run `pnpm generate:mail`,
// then paste each file into the Supabase dashboard (Authentication > Email Templates) with the subject below.
import { mkdirSync, writeFileSync } from "node:fs";
import { accountMailHtml } from "../server/lib/mail.ts";

// Supabase's redirect step is what brings a desktop sign-in back into the app (arty://confirm), so links keep it
const href = "{{ .ConfirmationURL }}";

const TEMPLATES = {
  // Subject: Arty hesabınızı onaylayın
  "confirm-signup": {
    heading: "E-postanızı onaylayın",
    text: "Arty’ye hoş geldiniz. Hesabınızı etkinleştirmek için aşağıdaki düğmeye tıklayın.",
    cta: "Hesabı onayla",
    preheader: "Hesabınızı etkinleştirmek için son adım.",
    reason: "Bu e-postayı siz talep etmediyseniz güvendesiniz, bağlantıya tıklanmadan hiçbir şey değişmez.",
  },
  // Subject: Arty’ye davet edildiniz
  invite: {
    heading: "Arty’ye davet edildiniz",
    text: "Arty’de bir hesap oluşturmanız için davet aldınız. Daveti kabul etmek ve hesabınızı oluşturmak için aşağıdaki düğmeye tıklayın.",
    cta: "Daveti kabul et",
    preheader: "Hesabınızı oluşturmak için daveti kabul edin.",
    reason: "Bu daveti beklemiyorsanız bu e-postayı görmezden gelebilirsiniz.",
  },
  // Subject: Arty giriş bağlantınız
  "magic-link": {
    heading: "Giriş bağlantınız hazır",
    text: "Arty hesabınıza girmek için aşağıdaki düğmeye tıklayın. Şifre girmenize gerek yok.",
    cta: "Giriş yap",
    preheader: "Hesabınıza girmek için bağlantınız hazır.",
    reason: "Giriş yapmaya çalışmadıysanız bu e-postayı görmezden gelebilirsiniz, bağlantıya tıklanmadan hiçbir şey değişmez.",
  },
  // Subject: Arty şifre sıfırlama talebi
  "reset-password": {
    heading: "Şifrenizi sıfırlayın",
    text: "Arty hesabınız için bir şifre sıfırlama talebi aldık. Yeni şifrenizi belirlemek için aşağıdaki düğmeye tıklayın.",
    cta: "Şifremi sıfırla",
    preheader: "Yeni şifrenizi belirlemek için bağlantınız.",
    reason: "Bu talebi siz yapmadıysanız şifreniz değişmez, e-postayı güvenle silebilirsiniz.",
  },
};

mkdirSync("supabase/templates", { recursive: true });
for (const [name, mail] of Object.entries(TEMPLATES)) writeFileSync(`supabase/templates/${name}.html`, accountMailHtml("https://arty.so", { ...mail, href }));
