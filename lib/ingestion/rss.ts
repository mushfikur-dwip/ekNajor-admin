import "server-only";

import Parser from "rss-parser";

const parser = new Parser({
  timeout: 15000,
  headers: {
    "user-agent": "ekNojor/0.1 RSS ingestion"
  }
});

export type ParsedRssArticle = {
  title: string;
  body: string;
  url: string;
  imageUrl: string | null;
  publishedAt: Date | null;
};

export async function fetchRssArticles(rssUrl: string): Promise<ParsedRssArticle[]> {
  const feed = await parser.parseURL(rssUrl);

  return feed.items
    .map((item) => {
      const url = item.link?.trim();
      const title = item.title?.trim();
      const body =
        item.contentSnippet?.trim() ||
        item.content?.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() ||
        "";

      if (!url || !title) return null;

      return {
        title,
        body,
        url,
        imageUrl: extractImage(item),
        publishedAt: item.isoDate ? new Date(item.isoDate) : null
      };
    })
    .filter((item): item is ParsedRssArticle => Boolean(item));
}

function extractImage(item: Parser.Item) {
  const enclosureUrl = item.enclosure?.url;
  if (enclosureUrl) return enclosureUrl;

  const mediaContent = (item as Parser.Item & { "media:content"?: { $?: { url?: string } } })[
    "media:content"
  ];
  return mediaContent?.$?.url ?? null;
}
