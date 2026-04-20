import { Resend } from "resend";

export default defineEventHandler(async (event) => {
  const to = getQuery(event).to as string | undefined;

  if (!to) {
    throw createError({ statusCode: 400, message: "?to= parametresi gerekli. Örnek: /api/test-mail?to=sen@example.com" });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const mailFrom = process.env.MAIL_FROM;
  const appUrl = process.env.APP_URL;

  if (!apiKey) throw createError({ statusCode: 500, message: "RESEND_API_KEY tanımlı değil" });
  if (!mailFrom) throw createError({ statusCode: 500, message: "MAIL_FROM tanımlı değil" });

  const resend = new Resend(apiKey);

  const result = await resend.emails.send({
    from: `Skarp Test <${mailFrom}>`,
    to: [to],
    subject: "Skarp Mail Testi",
    html: `<p>Bu bir test mailidir.</p><p>APP_URL: <strong>${appUrl ?? "(tanımlı değil)"}</strong></p><p>MAIL_FROM: <strong>${mailFrom}</strong></p>`,
  });

  if (result.error) {
    throw createError({ statusCode: 500, message: result.error.message, data: result.error });
  }

  return { ok: true, id: result.data?.id, to };
});
