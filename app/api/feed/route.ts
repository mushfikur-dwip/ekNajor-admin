import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toPublicNewsItem } from "@/lib/public-news";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");

  const items = await prisma.summary.findMany({
    where: {
      status: "published",
      ...(category
        ? {
            category: {
              slug: category
            }
          }
        : {})
    },
    include: {
      article: {
        include: {
          source: true
        }
      },
      category: true
    },
    orderBy: { publishedAt: "desc" },
    take: 20
  });

  return NextResponse.json({
    items: items.map(toPublicNewsItem),
    nextCursor: null
  });
}
