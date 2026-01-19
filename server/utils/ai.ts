// server/utils/ai.ts
import { bad } from "~~/server/utils/app";

const clean = (s: string) =>
  s
    .replace(/\s+/g, " ")
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
    .trim()
    .slice(0, 90);

const stripGreetings = (s: string) => s.replace(/^(merhaba|selam|hi|hello|dear|sayın)\b[^,\n:]{0,40}[,:\n]*/i, "");

const looksExtracted = (title: string, desc: string) => desc.toLowerCase().startsWith(title.toLowerCase().slice(0, 30));

const fallbackTitle = (desc: string) =>
  clean(
    desc
      .replace(/^(merhaba|selam|hi|hello).*?\n/i, "")
      .split(/[.!?\n]/)[0]
      .split(/\s+/)
      .slice(0, 6)
      .join(" "),
  );

/**
 * ✅ SAFE response reader
 */
const readResponseText = (r: any): string => {
  if (typeof r?.output_text === "string" && r.output_text.trim()) {
    return r.output_text;
  }

  const content = r?.output?.[0]?.content;
  if (Array.isArray(content)) {
    const text = content.find((c: any) => c.type === "output_text")?.text;
    if (typeof text === "string") return text;
  }

  return "";
};

export async function makeTicketTitle(description: string) {
  const { openaiApiKey, openaiModel } = useRuntimeConfig();
  if (!openaiApiKey) throw bad(500, "OPENAI_API_KEY is missing");

  const r: any = await $fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${openaiApiKey}`,
      "Content-Type": "application/json",
    },
    body: {
      model: openaiModel,
      temperature: 0.2,
      max_output_tokens: 60,
      instructions: `
You generate professional task titles.

Rules:
- Understand the WORK to be done.
- Ignore greetings, names, and polite language.
- Do NOT copy or shorten sentences from the text.
- Create a NEW title that describes the task.
- Use noun or verb+noun form.
- Max 8 words.
- Same language as the input.
- Output ONLY the title.
      `.trim(),
      input: description,
    },
  });

  let title = clean(readResponseText(r));
  title = stripGreetings(title);

  if (!title || looksExtracted(title, description)) {
    return fallbackTitle(description);
  }

  return title;
}
