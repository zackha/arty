// server/utils/ai.ts
import { createError } from "h3";

const MAX = 90;

const bad = (statusCode: number, statusMessage: string) => createError({ statusCode, statusMessage });

const norm = (s: string) =>
  s
    .replace(/\s+/g, " ")
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
    .trim()
    .slice(0, MAX);

const stripGreeting = (s: string) => s.replace(/^(merhaba|selam|hi|hello|dear|sayın)\b[^,\n:]{0,40}[,:\n]*/i, "").trim();

const isExtracted = (title: string, desc: string) => desc.toLowerCase().startsWith(title.toLowerCase().slice(0, 30));

const fallback = (desc: string) => norm((desc.replace(/^(merhaba|selam|hi|hello).*?\n/i, "").split(/[.!?\n]/)[0] ?? "").trim().split(/\s+/).slice(0, 8).join(" "));

const readText = (r: any) => {
  const ot = r?.output_text;
  if (typeof ot === "string" && ot.trim()) return ot;

  const content = r?.output?.[0]?.content;
  if (!Array.isArray(content)) return "";

  const item = content.find((c: any) => c?.type === "output_text" && typeof c?.text === "string");
  return item?.text ?? "";
};

export async function makeTicketTitle(description: string) {
  const { openaiApiKey, openaiModel } = useRuntimeConfig();
  if (!openaiApiKey) throw bad(500, "OPENAI_API_KEY is missing");

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 5000);

  try {
    const r: any = await $fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${openaiApiKey}`,
        "Content-Type": "application/json",
      },
      body: {
        model: openaiModel,
        temperature: 0.2,
        max_output_tokens: 60,
        instructions:
          "Create a professional task title. Detect language and write in the SAME language. Ignore greetings/names. Do NOT copy or shorten sentences. Output ONLY the title, one line, max 8 words, no quotes.",
        input: description,
      },
    });

    let title = stripGreeting(norm(readText(r)));
    if (!title || isExtracted(title, description)) title = fallback(description);
    return title || "Yeni Talep";
  } catch {
    // AI fail/timeout -> deterministic fallback
    return fallback(description) || "Yeni Talep";
  } finally {
    clearTimeout(t);
  }
}
