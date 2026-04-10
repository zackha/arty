const MAX_TITLE_LENGTH = 90;
const DEFAULT_TITLE = "Yeni Talep";

const normalize = (value: string) =>
  value
    .replace(/\s+/g, " ")
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
    .trim()
    .slice(0, MAX_TITLE_LENGTH);

const fallbackTitle = (description: string) => {
  const firstLine = description
    .replace(/^(merhaba|selam|hi|hello|dear|sayın)\b[^,\n:]{0,40}[,:\n]*/i, "")
    .split(/\n+/)
    .map(normalize)
    .find(Boolean);

  return normalize((firstLine ?? description).split(/[.!?]/)[0] ?? "").split(/\s+/).slice(0, 8).join(" ") || DEFAULT_TITLE;
};

const readOutputText = (response: any) => {
  if (typeof response?.output_text === "string" && response.output_text.trim()) return response.output_text;

  const content = response?.output?.[0]?.content;
  if (!Array.isArray(content)) return "";

  return content.find((item: any) => item?.type === "output_text" && typeof item?.text === "string")?.text ?? "";
};

const isTooCloseToDescription = (title: string, description: string) => {
  const probe = title.toLowerCase().slice(0, 30);
  return !!probe && description.toLowerCase().startsWith(probe);
};

export async function makeTicketTitle(description: string) {
  const { openaiApiKey, openaiModel } = useRuntimeConfig();
  const fallback = fallbackTitle(description);

  if (!openaiApiKey || !openaiModel) return fallback;

  try {
    const response: any = await $fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiApiKey}`,
        "Content-Type": "application/json",
      },
      body: {
        model: openaiModel,
        temperature: 0.2,
        max_output_tokens: 60,
        instructions:
          "Create a professional ticket title. Detect the language and write in the same language. Ignore greetings and names. Return one short line only, max 8 words, no quotes.",
        input: description,
      },
    });

    const title = normalize(readOutputText(response));
    return title && !isTooCloseToDescription(title, description) ? title : fallback;
  } catch {
    return fallback;
  }
}
