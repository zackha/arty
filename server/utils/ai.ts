const MAX_TITLE_LENGTH = 90;
const DEFAULT_TITLE = "Yeni Talep";

const clean = (value: string) =>
  value
    .replace(/\s+/g, " ")
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
    .trim()
    .slice(0, MAX_TITLE_LENGTH);

const fallbackTitle = (description: string) => {
  const text =
    description
      .replace(/^(merhaba|selam|hi|hello|dear|sayın)\b[^,\n:]{0,40}[,:\n]*/i, "")
      .split(/\n+/)
      .map(clean)
      .find(Boolean) || description;

  const title = clean(text.split(/[.!?]/)[0] || "")
    .split(" ")
    .slice(0, 8)
    .join(" ");

  return title || DEFAULT_TITLE;
};

const getOutputText = (response: any) =>
  typeof response?.output_text === "string" ? response.output_text : response?.output?.[0]?.content?.find((item: any) => item?.type === "output_text")?.text || "";

const isTooClose = (title: string, description: string) => !!title && description.toLowerCase().startsWith(title.toLowerCase().slice(0, 30));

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

    const title = clean(getOutputText(response));
    return title && !isTooClose(title, description) ? title : fallback;
  } catch {
    return fallback;
  }
}
