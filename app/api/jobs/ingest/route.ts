import { NextResponse } from "next/server";
import { summarizeArticle } from "@/lib/ai/summarize";
import { fetchRssArticles } from "@/lib/ingestion/rss";
import { fetchArticlePageContent } from "@/lib/ingestion/article-page";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const MIN_ARTICLE_WORDS = 60;

function hasValidCronSecret(request: Request) {
  const configured = process.env.CRON_SECRET;
  if (!configured) return false;
  return request.headers.get("authorization") === `Bearer ${configured}`;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user && !hasValidCronSecret(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimit = checkRateLimit(user?.id ?? "cron", 5, 60_000);
  if (!rateLimit.ok) {
    return NextResponse.json(
      { error: "Ingestion rate limit exceeded. Try again shortly." },
      { status: 429 }
    );
  }

  const sources = await prisma.source.findMany({
    where: { enabled: true },
    include: { defaultCategory: true },
    take: 10
  });
  const categories = await prisma.category.findMany({ orderBy: { order: "asc" } });

  if (categories.length === 0) {
    return NextResponse.json({ error: "At least one category is required" }, { status: 400 });
  }

  const results: Array<{
    sourceId: string;
    sourceName: string;
    created: number;
    skipped: number;
    skippedDuplicate: number;
    skippedShort: number;
    failed: number;
  }> = [];

  for (const source of sources) {
    let created = 0;
    let skipped = 0;
    let skippedDuplicate = 0;
    let skippedShort = 0;
    let failed = 0;

    try {
      const articles = (await fetchRssArticles(source.rssUrl)).slice(0, 5);

      for (const rssArticle of articles) {
        const existing = await prisma.article.findUnique({
          where: { originalUrl: rssArticle.url },
          select: { id: true }
        });
        if (existing) {
          skipped += 1;
          skippedDuplicate += 1;
          continue;
        }

        let body = rssArticle.body;
        let imageUrl = rssArticle.imageUrl;
        let wordCount = countWords(body);

        if (wordCount < MIN_ARTICLE_WORDS) {
          const pageContent = await fetchArticlePageContent(rssArticle.url);
          if (pageContent?.body) {
            body = pageContent.body;
            imageUrl = imageUrl ?? pageContent.imageUrl;
            wordCount = countWords(body);
          }
        }

        if (wordCount < MIN_ARTICLE_WORDS) {
          skipped += 1;
          skippedShort += 1;
          continue;
        }

        try {
          const article = await prisma.article.create({
            data: {
              sourceId: source.id,
              originalTitle: rssArticle.title,
              originalBody: body,
              originalUrl: rssArticle.url,
              imageUrl,
              fetchedAt: rssArticle.publishedAt ?? new Date()
            }
          });

          const ai = await summarizeArticle({
            title: rssArticle.title,
            body,
            categories: categories.map((category) => category.name)
          });
          const matchedCategory =
            categories.find((category) => category.name === ai.category) ??
            (source.defaultCategoryId
              ? categories.find((category) => category.id === source.defaultCategoryId)
              : null) ??
            categories[0];

          await prisma.summary.create({
            data: {
              articleId: article.id,
              headline: ai.headline,
              summary: ai.summary,
              categoryId: matchedCategory.id,
              status: "pending",
              aiGenerated: true
            }
          });

          created += 1;
        } catch {
          failed += 1;
        }
      }

      await prisma.source.update({
        where: { id: source.id },
        data: {
          lastFetchedAt: new Date(),
          reliability: failed > 0 && created === 0 ? "slow" : "ok"
        }
      });
    } catch {
      failed += 1;
      await prisma.source.update({
        where: { id: source.id },
        data: {
          reliability: "down"
        }
      });
    }

    results.push({
      sourceId: source.id,
      sourceName: source.name,
      created,
      skipped,
      skippedDuplicate,
      skippedShort,
      failed
    });
  }

  return NextResponse.json({ results });
}

function countWords(value: string) {
  return value.trim().split(/\s+/).filter(Boolean).length;
}
