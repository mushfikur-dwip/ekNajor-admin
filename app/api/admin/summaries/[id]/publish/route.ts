import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  const { user, response } = await requireApiUser();
  if (response) return response;

  const { id } = await context.params;
  const existing = await prisma.summary.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (existing.status !== "pending") {
    return NextResponse.json({ error: "Only pending summaries can be published" }, { status: 400 });
  }

  const item = await prisma.summary.update({
    where: { id },
    data: {
      status: "published",
      publishedAt: new Date(),
      editedById: user?.id
    }
  });

  return NextResponse.json({ item });
}
