"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Loader2, Newspaper } from "lucide-react";

type FeedItem = {
  id: string;
  headline: string;
  summary: string;
  publishedAt: string | null;
  imageUrl: string | null;
  originalUrl: string;
  source: {
    name: string;
    url: string;
  };
  article: {
    imageUrl: string | null;
    originalUrl: string;
    source: {
      name: string;
    };
  };
  category: {
    name: string;
    slug: string;
    color: string;
  };
};

type Category = {
  id: string;
  name: string;
  slug: string;
};

export function FeedClient({
  initialCategory
}: {
  initialCategory?: string;
}) {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [category, setCategory] = useState(initialCategory ?? "");
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");

  const feedUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    return `/api/feed${params.toString() ? `?${params.toString()}` : ""}`;
  }, [category]);

  useEffect(() => {
    let alive = true;

    async function load() {
      setStatus("loading");
      setError("");

      try {
        const [feedResponse, categoryResponse] = await Promise.all([
          fetch(feedUrl),
          fetch("/api/categories")
        ]);
        if (!feedResponse.ok) throw new Error("Feed load failed.");
        if (!categoryResponse.ok) throw new Error("Category load failed.");

        const feedData = (await feedResponse.json()) as { items: FeedItem[] };
        const categoryData = (await categoryResponse.json()) as { items: Category[] };
        if (!alive) return;

        setItems(feedData.items);
        setCategories(categoryData.items);
        setStatus("ready");
      } catch (loadError) {
        if (!alive) return;
        setError(loadError instanceof Error ? loadError.message : "Feed load failed.");
        setStatus("error");
      }
    }

    void load();

    return () => {
      alive = false;
    };
  }, [feedUrl]);

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 border-b border-stone-200 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-semibold text-brand">Reader Feed</p>
          <h1 className="font-serif text-4xl font-bold text-ink">এক নজরে সব খবর</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-stone-600">
            Published summaries only. প্রতিটি খবরের সঙ্গে source attribution ও মূল খবরের link থাকবে।
          </p>
        </div>
      </section>

      <section className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setCategory("")}
          className={`h-10 shrink-0 rounded-full px-4 text-sm font-bold ${
            category === "" ? "bg-brand text-white" : "border border-stone-300 bg-white text-stone-700"
          }`}
        >
          সব
        </button>
        {categories.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setCategory(item.slug)}
            className={`h-10 shrink-0 rounded-full px-4 text-sm font-bold ${
              category === item.slug
                ? "bg-brand text-white"
                : "border border-stone-300 bg-white text-stone-700"
            }`}
          >
            {item.name}
          </button>
        ))}
      </section>

      {status === "loading" ? (
        <div className="flex min-h-56 items-center justify-center rounded-lg border border-dashed border-stone-300">
          <Loader2 className="animate-spin text-brand" size={28} />
        </div>
      ) : null}

      {status === "error" ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-5 text-sm font-semibold text-red-800">
          {error}
        </div>
      ) : null}

      {status === "ready" && items.length === 0 ? (
        <div className="grid min-h-64 place-items-center rounded-lg border border-dashed border-stone-300 bg-white p-6 text-center">
          <div>
            <Newspaper className="mx-auto text-brand" size={34} />
            <p className="mt-3 font-serif text-xl font-bold">এখনও published খবর নেই</p>
            <p className="mt-2 text-sm text-stone-600">
              Admin panel থেকে summary publish করলে reader feed-এ দেখা যাবে।
            </p>
          </div>
        </div>
      ) : null}

      {status === "ready" ? (
        <section className="grid gap-4">
          {items.map((item) => (
            <article
              key={item.id}
              className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm transition hover:border-brand/50 hover:shadow-md"
            >
              {item.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.imageUrl}
                  alt=""
                  className="mb-4 aspect-[16/9] w-full rounded-md object-cover"
                  loading="lazy"
                />
              ) : null}
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-stone-500">
                <span
                  className="rounded-full px-3 py-1 text-white"
                  style={{ backgroundColor: item.category.color }}
                >
                  {item.category.name}
                </span>
                <span>{item.source.name}</span>
                {item.publishedAt ? <span>{formatDate(item.publishedAt)}</span> : null}
              </div>
              <Link href={`/article/${item.id}`}>
                <h2 className="mt-3 font-serif text-2xl font-bold leading-9 text-ink">
                  {item.headline}
                </h2>
              </Link>
              <p className="mt-3 text-base leading-8 text-stone-700">{item.summary}</p>
              <div className="mt-4 rounded-md border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-600">
                Source: {item.source.name}. ekNojor summary paraphrased from the original report.
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Link href={`/article/${item.id}`} className="text-sm font-bold text-brand">
                  বিস্তারিত পড়ুন
                </Link>
                <a
                  href={item.originalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-stone-600"
                >
                  মূল খবর
                  <ExternalLink size={14} />
                </a>
              </div>
            </article>
          ))}
        </section>
      ) : null}
    </div>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("bn-BD", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}
