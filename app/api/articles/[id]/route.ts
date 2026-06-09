import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toPublicNewsItem } from "@/lib/public-news";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  const item = await prisma.summary.findFirst({
    where: {
      id,
      status: "published"
    },
    include: {
      article: { include: { source: true } },
      category: true
    }
  });

  if (!item) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ item: toPublicNewsItem(item) });
}
