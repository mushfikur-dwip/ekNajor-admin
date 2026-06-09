import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock3, Database, Newspaper } from "lucide-react";
import { StatusPill } from "@/components/ui/status-pill";
import { requireAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EnvStatus } from "@/components/admin/env-status";
import { PasswordChangeForm } from "@/components/admin/password-change-form";
import { getEnvStatus } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  await requireAdminUser();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [pendingCount, enabledSourceCount, publishedTodayCount, latestPending, sources] =
    await Promise.all([
      prisma.summary.count({ where: { status: "pending" } }),
      prisma.source.count({ where: { enabled: true } }),
      prisma.summary.count({
        where: {
          status: "published",
          publishedAt: { gte: today }
        }
      }),
      prisma.summary.findMany({
        where: { status: "pending" },
        include: {
          article: { include: { source: true } },
          category: true
        },
        orderBy: { createdAt: "desc" },
        take: 3
      }),
      prisma.source.findMany({
        orderBy: { updatedAt: "desc" },
        take: 5
      })
    ]);

  const metrics = [
    { label: "Pending drafts", value: pendingCount.toString(), icon: Clock3 },
    { label: "Enabled sources", value: enabledSourceCount.toString(), icon: Newspaper },
    { label: "Published today", value: publishedTodayCount.toString(), icon: CheckCircle2 },
    { label: "Pipeline mode", value: "DB", icon: Database }
  ];

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-5 rounded-lg border border-stone-200 bg-white p-6 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-semibold text-brand">Human-reviewed AI newsroom</p>
          <h2 className="mt-2 font-serif text-3xl font-bold text-ink">Publishing pipeline</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-stone-600">
            RSS source থেকে AI draft আসবে, editor review করবে, তারপর publish হলে reader feed-এ যাবে।
          </p>
        </div>
        <Link
          href="/admin/queue"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white"
        >
          Review queue
          <ArrowRight size={17} />
        </Link>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="rounded-lg border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-stone-500">{metric.label}</p>
                <Icon className="text-brand" size={19} />
              </div>
              <p className="mt-4 text-3xl font-bold text-ink">{metric.value}</p>
            </div>
          );
        })}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-lg border border-stone-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl font-bold">Latest pending</h3>
            <Link href="/admin/queue" className="text-sm font-semibold text-brand">
              সব দেখুন
            </Link>
          </div>
          <div className="mt-5 space-y-4">
            {latestPending.length === 0 ? (
              <p className="rounded-md border border-dashed border-stone-300 p-4 text-sm text-stone-600">
                কোনো pending draft নেই। Ingestion চালালে নতুন draft এখানে আসবে।
              </p>
            ) : (
              latestPending.map((item) => (
              <article key={item.id} className="rounded-md border border-stone-200 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill tone="pending">Pending</StatusPill>
                  <span className="text-xs font-semibold text-stone-500">
                    {item.article.source.name}
                  </span>
                </div>
                <h4 className="mt-3 font-serif text-lg font-bold">{item.headline}</h4>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-stone-600">{item.summary}</p>
              </article>
              ))
            )}
          </div>
        </div>

        <div className="rounded-lg border border-stone-200 bg-white p-6">
          <h3 className="font-serif text-xl font-bold">Source health</h3>
          <div className="mt-5 space-y-3">
            {sources.map((source) => (
              <div key={source.id} className="flex items-center justify-between gap-3 border-b border-stone-100 pb-3">
                <div>
                  <p className="text-sm font-bold">{source.name}</p>
                  <p className="mt-1 text-xs text-stone-500">{source.enabled ? "Enabled" : "Disabled"}</p>
                </div>
                <StatusPill tone={source.reliability}>{source.reliability}</StatusPill>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <EnvStatus status={getEnvStatus()} />
        <PasswordChangeForm />
      </section>
    </div>
  );
}
