import "server-only";

type SummarizeInput = {
  title: string;
  body: string;
  categories: string[];
};

export type SummarizeOutput = {
  headline: string;
  summary: string;
  category: string;
};

type AiProvider = "openrouter" | "openai" | "anthropic";

const systemPrompt =
  "তুমি ekNojor নিউজ অ্যাপের সারাংশকারী। নিরপেক্ষ, তথ্যনির্ভর বাংলা output দাও। কোনো মতামত, অনুমান, sensational language বা markdown দেবে না। শুধু valid JSON দাও।";

function buildUserPrompt(input: SummarizeInput) {
  return `নিচের article থেকে JSON তৈরি করো:
{
  "headline": "১২ শব্দের নিচে নিরপেক্ষ বাংলা শিরোনাম",
  "summary": "৫৫-৬৫ শব্দের নিরপেক্ষ বাংলা সারাংশ",
  "category": "এই তালিকার একটি category: ${input.categories.join(", ")}"
}

Title:
${input.title}

Body:
${input.body.slice(0, 12000)}`;
}

function extractJson(text: string) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("AI response did not contain a JSON object.");
  }
  return text.slice(start, end + 1);
}

export async function summarizeArticle(input: SummarizeInput): Promise<SummarizeOutput> {
  const provider = getAiProvider();

  if (provider === "openrouter") {
    return parseSummaryJson(await summarizeWithOpenRouter(input));
  }

  if (provider === "openai") {
    return parseSummaryJson(await summarizeWithOpenAi(input));
  }

  return parseSummaryJson(await summarizeWithAnthropic(input));
}

function getAiProvider(): AiProvider {
  const configured = process.env.AI_PROVIDER?.toLowerCase();
  if (configured === "openrouter" || configured === "openai" || configured === "anthropic") {
    return configured;
  }

  if (process.env.OPENROUTER_API_KEY) return "openrouter";
  if (process.env.OPENAI_API_KEY) return "openai";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";

  return "openrouter";
}

async function summarizeWithOpenRouter(input: SummarizeInput) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured.");
  }

  return callChatCompletions({
    providerName: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1/chat/completions",
    apiKey,
    model: process.env.OPENROUTER_MODEL ?? "openrouter/free",
    input,
    extraHeaders: {
      "HTTP-Referer": process.env.OPENROUTER_SITE_URL ?? "http://localhost:3000",
      "X-Title": process.env.OPENROUTER_APP_NAME ?? "ekNojor"
    }
  });
}

async function summarizeWithOpenAi(input: SummarizeInput) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  return callChatCompletions({
    providerName: "OpenAI",
    baseUrl: "https://api.openai.com/v1/chat/completions",
    apiKey,
    model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    input
  });
}

async function callChatCompletions({
  providerName,
  baseUrl,
  apiKey,
  model,
  input,
  extraHeaders
}: {
  providerName: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  input: SummarizeInput;
  extraHeaders?: Record<string, string>;
}) {
  const response = await fetch(baseUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
      ...extraHeaders
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: 1000,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: buildUserPrompt(input) }
      ],
      response_format: { type: "json_object" }
    })
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`${providerName} summarization failed: ${response.status} ${detail}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error(`${providerName} response did not include text content.`);

  return text;
}

async function summarizeWithAnthropic(input: SummarizeInput) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not configured.");
  }

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL ?? "claude-3-5-sonnet-latest",
      max_tokens: 1000,
      temperature: 0.2,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: buildUserPrompt(input)
        }
      ]
    })
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Claude summarization failed: ${response.status} ${detail}`);
  }

  const data = (await response.json()) as {
    content?: Array<{ type: string; text?: string }>;
  };
  const text = data.content?.find((item) => item.type === "text")?.text;
  if (!text) throw new Error("Claude response did not include text content.");

  return text;
}

function parseSummaryJson(text: string): SummarizeOutput {
  const parsed = JSON.parse(extractJson(text)) as Partial<SummarizeOutput>;
  if (!parsed.headline || !parsed.summary || !parsed.category) {
    throw new Error("AI JSON is missing headline, summary, or category.");
  }

  return {
    headline: parsed.headline,
    summary: parsed.summary,
    category: parsed.category
  };
}
