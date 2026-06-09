import "server-only";

type ArticlePageContent = {
  body: string;
  imageUrl: string | null;
};

export async function fetchArticlePageContent(url: string): Promise<ArticlePageContent | null> {
  const response = await fetch(url, {
    headers: {
      "user-agent": "ekNojor/0.1 article fetcher",
      accept: "text/html,application/xhtml+xml"
    },
    signal: AbortSignal.timeout(15000)
  });

  if (!response.ok) return null;

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html")) return null;

  const html = await response.text();
  const body = extractReadableText(html);
  if (!body) return null;

  return {
    body,
    imageUrl: extractMetaImage(html)
  };
}

function extractReadableText(html: string) {
  const candidates = [
    matchTagContent(html, "article"),
    matchTagContent(html, "main"),
    matchByClassOrId(html, "content"),
    matchByClassOrId(html, "article"),
    matchByClassOrId(html, "news")
  ].filter(Boolean);

  const source = candidates.length > 0 ? largestText(candidates) : html;
  const paragraphs = [...source.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((match) => htmlToText(match[1]))
    .filter((text) => text.split(/\s+/).filter(Boolean).length >= 6);

  const paragraphText = paragraphs.join("\n\n").trim();
  if (paragraphText.split(/\s+/).filter(Boolean).length >= 40) {
    return paragraphText;
  }

  return htmlToText(source);
}

function matchTagContent(html: string, tag: string) {
  const match = html.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return match?.[1] ?? "";
}

function matchByClassOrId(html: string, token: string) {
  const pattern = new RegExp(
    `<([a-z0-9]+)\\b[^>]*(?:class|id)=["'][^"']*${token}[^"']*["'][^>]*>([\\s\\S]*?)<\\/\\1>`,
    "i"
  );
  return html.match(pattern)?.[2] ?? "";
}

function largestText(values: string[]) {
  return values.reduce((largest, value) => (htmlToText(value).length > htmlToText(largest).length ? value : largest), "");
}

function htmlToText(html: string) {
  return decodeHtmlEntities(
    html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, " ")
      .replace(/<header\b[^>]*>[\s\S]*?<\/header>/gi, " ")
      .replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

function decodeHtmlEntities(value: string) {
  return value
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function extractMetaImage(html: string) {
  const patterns = [
    /<meta\b[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["'][^>]*>/i,
    /<meta\b[^>]*content=["']([^"']+)["'][^>]*property=["']og:image["'][^>]*>/i,
    /<meta\b[^>]*name=["']twitter:image["'][^>]*content=["']([^"']+)["'][^>]*>/i,
    /<meta\b[^>]*content=["']([^"']+)["'][^>]*name=["']twitter:image["'][^>]*>/i
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern)?.[1]?.trim();
    if (match) return match;
  }

  return null;
}
