import { z } from "zod";

const schema = z.object({
  text: z.string().min(1).max(5000),
  instruction: z.string().min(1).max(500),
});

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, schema.parse);
  const result = await editText(body.text, body.instruction);
  if (!result) throw createError({ statusCode: 503, message: "AI servisi şu anda kullanılamıyor" });
  return { result };
});
