import type { Prisma } from "@prisma/client";

type PublicNewsItem = Prisma.SummaryGetPayload<{
  include: {
    article: {
      include: {
        source: true;
      };
    };
    category: true;
  };
}>;

export function toPublicNewsItem(item: PublicNewsItem) {
  return {
    id: item.id,
    headline: item.headline,
    summary: item.summary,
    status: item.status,
    publishedAt: item.publishedAt,
    imageUrl: item.article.imageUrl,
    originalUrl: item.article.originalUrl,
    source: {
      id: item.article.source.id,
      name: item.article.source.name,
      url: item.article.source.url
    },
    category: {
      id: item.category.id,
      name: item.category.name,
      slug: item.category.slug,
      color: item.category.color
    },
    article: {
      id: item.article.id,
      imageUrl: item.article.imageUrl,
      originalUrl: item.article.originalUrl,
      source: {
        id: item.article.source.id,
        name: item.article.source.name,
        url: item.article.source.url
      }
    }
  };
}
