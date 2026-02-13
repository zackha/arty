import { sendTicketAssignedEmail } from "~~/server/utils/mailer";

export default defineEventHandler(async () => {
  const result = await sendTicketAssignedEmail({
    to: "unknowndarkkman@gmail.com",
    firstName: "Sefa",
    avatarPath:
      "https://hshnfofrnxoueoasjqzr.supabase.co/storage/v1/object/public/user-avatars/b121cb11-171a-4259-9e96-e06bab9cdcec/dcb9101c-fde2-47b2-9df6-a42a5adffcc1/avatar.jpeg",
    ticket: {
      id: "868ae89c-d4ad-45bc-a0a3-bcb16d389ef0",
      title: "İleri Excel Teknikleri Eğitim Materyalleri Talebi",
      description: "Satır 1\nSatır 2\nSatır 3\nSatır 4 (görünmemeli)",
      priority: "medium",
      status: "open",
    },
  });

  return result;
});
