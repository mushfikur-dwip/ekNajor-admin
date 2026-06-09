import { SourceManager } from "@/components/admin/source-manager";
import { requireAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function SourcesPage() {
  await requireAdminUser();

  const sources = await prisma.source.findMany({
    select: {
      id: true,
      name: true,
      url: true,
      rssUrl: true,
      enabled: true,
      reliability: true,
      defaultCategory: {
        select: {
          id: true,
          name: true
        }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  const categories = await prisma.category.findMany({
    select: {
      id: true,
      name: true
    },
    orderBy: { order: "asc" }
  });

  return <SourceManager sources={sources} categories={categories} />;
}
