import { sendTicketAssignedEmail } from "~~/server/utils/mailer";

export default defineEventHandler(async (event) => {
  const result = await sendTicketAssignedEmail(event, {
    to: ["sefabulak@icloud.com"],
    cc: ["zckhtln@icloud.com", "hatlen@usa.com"],
    bcc: ["unknowndarkkman@gmail.com"],
    firstName: "Sefa",
    lastName: "Bulak",
    avatarPath: "b121cb11-171a-4259-9e96-e06bab9cdcec/5d01dfb1-28d1-414e-80f1-a965bff56450/avatar.jpeg",
    ticket: {
      id: "868ae89c-d4ad-45bc-a0a3-bcb16d389ef0",
      number: 1234,
      title: "İleri Excel Teknikleri Eğitim Materyalleri Talebi",
      description: "Satır 1\nSatır 2\nSatır 3\nSatır 4 (görünmemeli)",
      priority: "medium",
      status: "open",
    },
  });

  return result;
});
