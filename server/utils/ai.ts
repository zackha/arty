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

// AI only moves a ticket forward: a resolved ticket stays resolved even when a closing note follows.
const ACTIVE_STATUSES = new Set(["open", "in_progress"]);

export async function inferTicketStatus(comment: string, currentStatus: string): Promise<"in_progress" | "resolved" | null> {
  if (!ACTIVE_STATUSES.has(currentStatus)) return null;

  const { openaiApiKey, openaiModel } = useRuntimeConfig();
  if (!openaiApiKey || !openaiModel) return null;

  try {
    const plain = comment
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const response: any = await $fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${openaiApiKey}`, "Content-Type": "application/json" },
      body: {
        model: openaiModel,
        max_tokens: 5,
        temperature: 0,
        messages: [
          {
            role: "system",
            content:
              "You are a ticket status classifier. Reply with exactly one word: in_progress, resolved, or no_change. " +
              "Reply 'in_progress' if work has started. Reply 'resolved' if work is done. Otherwise reply 'no_change'.",
          },
          { role: "user", content: plain },
        ],
      },
    });

    const raw: string = response?.choices?.[0]?.message?.content?.trim().toLowerCase() ?? "";
    if (raw === "in_progress" && currentStatus !== "in_progress") return "in_progress";
    if (raw === "resolved" && currentStatus !== "resolved") return "resolved";
    return null;
  } catch {
    return null;
  }
}

export async function editText(text: string, instruction: string): Promise<string | null> {
  const { openaiApiKey, openaiModel } = useRuntimeConfig();
  if (!openaiApiKey || !openaiModel) return null;

  try {
    const response: any = await $fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${openaiApiKey}`, "Content-Type": "application/json" },
      body: {
        model: openaiModel,
        temperature: 0.3,
        max_tokens: 2000,
        messages: [
          {
            role: "system",
            content:
              "You are a text editor. Apply the instruction to the text. " +
              "Return only the edited text — no explanations, no commentary. " +
              "Preserve the original language and markdown formatting.",
          },
          { role: "user", content: `Instruction: ${instruction}\n\nText:\n${text}` },
        ],
      },
    });

    const result: string = response?.choices?.[0]?.message?.content?.trim() ?? "";
    return result || null;
  } catch {
    return null;
  }
}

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
