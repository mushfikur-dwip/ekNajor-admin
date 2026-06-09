import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { summarizeArticle } from "@/lib/ai/summarize";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  const { user, response } = await requireApiUser();
  if (response) return response;

  const { id } = await context.params;
  const existing = await prisma.summary.findUnique({
    where: { id },
    include: { article: true }
  });

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const categories = await prisma.category.findMany({ orderBy: { order: "asc" } });
  const ai = await summarizeArticle({
    title: existing.article.originalTitle,
    body: existing.article.originalBody,
    categories: categories.map((category) => category.name)
  });
  const matchedCategory =
    categories.find((category) => category.name === ai.category) ??
    categories.find((category) => category.id === existing.categoryId) ??
    categories[0];

  const item = await prisma.summary.update({
    where: { id },
    data: {
      headline: ai.headline,
      summary: ai.summary,
      categoryId: matchedCategory.id,
      aiGenerated: true,
      editedById: user?.id
    }
  });

  return NextResponse.json({ item });
}
