import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { response } = await requireApiUser();
  if (response) return response;

  const items = await prisma.summary.findMany({
    where: { status: "pending" },
    include: {
      article: { include: { source: true } },
      category: true
    },
    orderBy: { createdAt: "desc" },
    take: 50
  });

  return NextResponse.json({
    items,
    nextCursor: null
  });
}
