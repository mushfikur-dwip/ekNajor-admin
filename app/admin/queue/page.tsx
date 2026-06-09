import { ReviewQueueClient } from "@/components/admin/review-queue-client";
import { requireAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ReviewQueuePage() {
  await requireAdminUser();

  const queueSummaries = await prisma.summary.findMany({
    where: { status: "pending" },
    select: {
      id: true,
      headline: true,
      summary: true,
      status: true,
      article: {
        select: {
          originalUrl: true,
          source: {
            select: {
              name: true
            }
          }
        }
      },
      category: {
        select: {
          id: true,
          name: true,
          slug: true
        }
      }
    },
    orderBy: { createdAt: "desc" },
    take: 25
  });

  const categories = await prisma.category.findMany({
    select: {
      id: true,
      name: true,
      slug: true
    },
    orderBy: { order: "asc" }
  });

  return <ReviewQueueClient items={queueSummaries} categories={categories} />;
}
