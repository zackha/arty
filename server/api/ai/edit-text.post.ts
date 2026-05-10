import { bad, body, mustUid } from "~~/server/lib/app";
import { EditTextSchema } from "~~/shared/utils/schemas";

export default defineEventHandler(async (event) => {
  await mustUid(event);
  const b = await body(event, EditTextSchema);
  const result = await editText(b.text, b.instruction);
  if (!result) throw bad(503, "AI servisi şu anda kullanılamıyor");
  return { result };
});
