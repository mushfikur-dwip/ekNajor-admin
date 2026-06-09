"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ExternalLink, Loader2 } from "lucide-react";

type ArticleItem = {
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
    originalUrl: string;
    source: {
      name: string;
      url: string;
    };
  };
  category: {
    name: string;
    slug: string;
    color: string;
  };
};

export function ArticleClient({ id }: { id: string }) {
  const [item, setItem] = useState<ArticleItem | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        const response = await fetch(`/api/articles/${id}`);
        if (!response.ok) throw new Error("Article not found.");
        const data = (await response.json()) as { item: ArticleItem };
        if (!alive) return;
        setItem(data.item);
        setStatus("ready");
      } catch (loadError) {
        if (!alive) return;
        setError(loadError instanceof Error ? loadError.message : "Article load failed.");
        setStatus("error");
      }
    }

    void load();

    return () => {
      alive = false;
    };
  }, [id]);

  if (status === "loading") {
    return (
      <div className="flex min-h-80 items-center justify-center rounded-lg border border-dashed border-stone-300">
        <Loader2 className="animate-spin text-brand" size={28} />
      </div>
    );
  }

  if (status === "error" || !item) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-5 text-sm font-semibold text-red-800">
        {error}
      </div>
    );
  }

  return (
    <article className="rounded-lg border border-stone-200 bg-white p-6 shadow-sm md:p-8">
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-stone-500">
        <Link
          href={`/category/${item.category.slug}`}
          className="rounded-full px-3 py-1 text-white"
          style={{ backgroundColor: item.category.color }}
        >
          {item.category.name}
        </Link>
        <span>{item.article.source.name}</span>
      </div>
      <h1 className="mt-5 font-serif text-4xl font-bold leading-tight text-ink">{item.headline}</h1>
      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.imageUrl}
          alt=""
          className="mt-6 aspect-[16/9] w-full rounded-md object-cover"
        />
      ) : null}
      <p className="mt-5 text-xl leading-10 text-stone-700">{item.summary}</p>
      <div className="mt-6 rounded-md border border-stone-200 bg-stone-50 p-4 text-sm leading-6 text-stone-700">
        Source attribution: এই সারাংশটি {item.source.name} থেকে paraphrase করা হয়েছে। সম্পূর্ণ
        প্রতিবেদন পড়তে মূল খবরের link ব্যবহার করুন।
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <a
          href={item.originalUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-11 items-center gap-2 rounded-md bg-brand px-4 text-sm font-bold text-white"
        >
          মূল খবর
          <ExternalLink size={16} />
        </a>
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-md border border-stone-300 bg-white px-4 text-sm font-bold text-stone-700"
        >
          Feed
        </Link>
      </div>
    </article>
  );
}
