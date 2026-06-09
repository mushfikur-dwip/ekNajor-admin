import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const { user, response } = await requireApiUser();
  if (response) return response;

  const { id } = await context.params;
  const body = (await request.json()) as {
    headline?: string;
    summary?: string;
    categoryId?: string;
  };

  if (!body.headline || body.headline.trim().length < 8) {
    return NextResponse.json({ error: "Headline must be at least 8 characters" }, { status: 400 });
  }

  if (!body.summary || body.summary.trim().split(/\s+/).filter(Boolean).length < 25) {
    return NextResponse.json({ error: "Summary must be at least 25 words" }, { status: 400 });
  }

  if (!body.categoryId) {
    return NextResponse.json({ error: "Category is required" }, { status: 400 });
  }

  const category = await prisma.category.findUnique({ where: { id: body.categoryId } });
  if (!category) {
    return NextResponse.json({ error: "Invalid category" }, { status: 400 });
  }

  const item = await prisma.summary.update({
    where: { id },
    data: {
      headline: body.headline.trim(),
      summary: body.summary.trim(),
      categoryId: body.categoryId,
      editedById: user?.id
    }
  });

  return NextResponse.json({ item });
}
