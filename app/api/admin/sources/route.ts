import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { response } = await requireApiUser();
  if (response) return response;

  const items = await prisma.source.findMany({
    include: { defaultCategory: true },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const { user, response } = await requireApiUser();
  if (response) return response;
  if (user?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json()) as {
    name?: string;
    url?: string;
    rssUrl?: string;
    defaultCategoryId?: string;
  };

  const validationError = validateSourceInput(body);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  if (body.defaultCategoryId) {
    const category = await prisma.category.findUnique({ where: { id: body.defaultCategoryId } });
    if (!category) return NextResponse.json({ error: "Invalid category" }, { status: 400 });
  }

  if (!body.name || !body.url || !body.rssUrl) {
    return NextResponse.json({ error: "name, url, and rssUrl are required" }, { status: 400 });
  }

  const item = await prisma.source.create({
    data: {
      name: body.name.trim(),
      url: body.url.trim(),
      rssUrl: body.rssUrl.trim(),
      defaultCategoryId: body.defaultCategoryId || null
    }
  });

  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { user, response } = await requireApiUser();
  if (response) return response;
  if (user?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json()) as {
    id?: string;
    name?: string;
    url?: string;
    rssUrl?: string;
    defaultCategoryId?: string | null;
    enabled?: boolean;
  };

  if (!body.id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  const validationError = validateSourceInput(body, true);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  if (body.defaultCategoryId) {
    const category = await prisma.category.findUnique({ where: { id: body.defaultCategoryId } });
    if (!category) return NextResponse.json({ error: "Invalid category" }, { status: 400 });
  }

  const item = await prisma.source.update({
    where: { id: body.id },
    data: {
      name: body.name?.trim(),
      url: body.url?.trim(),
      rssUrl: body.rssUrl?.trim(),
      defaultCategoryId: body.defaultCategoryId,
      enabled: body.enabled
    }
  });

  return NextResponse.json({ item });
}

function validateSourceInput(
  body: {
    name?: string;
    url?: string;
    rssUrl?: string;
    defaultCategoryId?: string | null;
  },
  partial = false
) {
  if (!partial || body.name !== undefined) {
    if (!body.name || body.name.trim().length < 2) return "Source name is required";
  }
  if (!partial || body.url !== undefined) {
    if (!body.url || !isValidHttpUrl(body.url)) return "Valid website URL is required";
  }
  if (!partial || body.rssUrl !== undefined) {
    if (!body.rssUrl || !isValidHttpUrl(body.rssUrl)) return "Valid RSS URL is required";
  }
  return null;
}

function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
