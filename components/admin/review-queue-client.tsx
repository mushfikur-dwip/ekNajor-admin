"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, RefreshCw, Save, Send, XCircle } from "lucide-react";
import { StatusPill } from "@/components/ui/status-pill";
import { Toast, type ToastState } from "@/components/ui/toast";

type QueueItem = {
  id: string;
  headline: string;
  summary: string;
  status: "pending" | "published" | "rejected";
  article: {
    originalUrl: string;
    source: {
      name: string;
    };
  };
  category: {
    id: string;
    name: string;
    slug: string;
  };
};

type Category = {
  id: string;
  name: string;
  slug: string;
};

export function ReviewQueueClient({
  items,
  categories
}: {
  items: QueueItem[];
  categories: Category[];
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState(items[0]?.id ?? "");
  const selected = useMemo(
    () => items.find((item) => item.id === selectedId) ?? items[0] ?? null,
    [items, selectedId]
  );
  const [headline, setHeadline] = useState(selected?.headline ?? "");
  const [summary, setSummary] = useState(selected?.summary ?? "");
  const [categoryId, setCategoryId] = useState(selected?.category.id ?? "");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<ToastState>(null);
  const [isPending, startTransition] = useTransition();
  const [action, setAction] = useState<string | null>(null);

  useEffect(() => {
    if (!selected) return;
    setHeadline(selected.headline);
    setSummary(selected.summary);
    setCategoryId(selected.category.id);
    setFieldErrors({});
  }, [selected]);

  function selectItem(item: QueueItem) {
    setSelectedId(item.id);
    setHeadline(item.headline);
    setSummary(item.summary);
    setCategoryId(item.category.id);
    setFieldErrors({});
  }

  function validate() {
    const errors: Record<string, string> = {};
    if (headline.trim().length < 8) errors.headline = "Headline অন্তত ৮ character হতে হবে।";
    if (summary.trim().split(/\s+/).filter(Boolean).length < 25) {
      errors.summary = "Summary খুব ছোট। অন্তত ২৫ word রাখুন।";
    }
    if (!categoryId) errors.categoryId = "Category নির্বাচন করুন।";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function request(path: string, init?: RequestInit) {
    const response = await fetch(path, {
      ...init,
      headers: {
        "content-type": "application/json",
        ...init?.headers
      }
    });

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      throw new Error(data?.error ?? "Request failed");
    }
  }

  function refresh(message: string) {
    setToast({ tone: "success", message });
    startTransition(() => router.refresh());
  }

  async function saveSelectedDraft() {
    if (!selected || !validate()) return false;

    await request(`/api/admin/summaries/${selected.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        headline: headline.trim(),
        summary: summary.trim(),
        categoryId
      })
    });
    return true;
  }

  async function saveDraft() {
    try {
      setAction("save");
      const saved = await saveSelectedDraft();
      if (saved) refresh("Draft saved.");
    } catch (error) {
      setToast({ tone: "error", message: error instanceof Error ? error.message : "Save failed." });
    } finally {
      setAction(null);
    }
  }

  async function publishDraft() {
    if (!selected || !validate()) return;

    if (!window.confirm("এই draft publish করবেন? Published হলে reader feed-এ দেখা যাবে।")) return;

    try {
      setAction("publish");
      const saved = await saveSelectedDraft();
      if (!saved) return;
      await request(`/api/admin/summaries/${selected.id}/publish`, { method: "POST" });
      refresh("Summary published.");
    } catch (error) {
      setToast({ tone: "error", message: error instanceof Error ? error.message : "Publish failed." });
    } finally {
      setAction(null);
    }
  }

  async function rejectDraft() {
    if (!selected) return;

    if (!window.confirm("এই draft reject করবেন?")) return;

    try {
      setAction("reject");
      await request(`/api/admin/summaries/${selected.id}/reject`, { method: "POST" });
      refresh("Summary rejected.");
    } catch (error) {
      setToast({ tone: "error", message: error instanceof Error ? error.message : "Reject failed." });
    } finally {
      setAction(null);
    }
  }

  async function regenerateDraft() {
    if (!selected) return;

    try {
      setAction("regenerate");
      await request(`/api/admin/summaries/${selected.id}/regenerate`, { method: "POST" });
      refresh("AI summary regenerated.");
    } catch (error) {
      setToast({
        tone: "error",
        message: error instanceof Error ? error.message : "Regenerate failed."
      });
    } finally {
      setAction(null);
    }
  }

  const wordCount = summary.trim().split(/\s+/).filter(Boolean).length;
  const targetClass =
    wordCount >= 55 && wordCount <= 65
      ? "text-emerald-700"
      : wordCount < 55
        ? "text-amber-700"
        : "text-red-700";

  return (
    <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
      <section className="rounded-lg border border-stone-200 bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-brand">Review Queue</p>
            <h2 className="font-serif text-2xl font-bold">Pending drafts</h2>
          </div>
          <StatusPill tone="pending">{items.length} pending</StatusPill>
        </div>

        <div className="mt-5 space-y-3">
          {items.length === 0 ? (
            <p className="rounded-md border border-dashed border-stone-300 p-4 text-sm text-stone-600">
              কোনো pending draft নেই।
            </p>
          ) : (
            items.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => selectItem(item)}
                className={`block w-full rounded-md border p-4 text-left transition ${
                  selected?.id === item.id
                    ? "border-brand bg-brand/5"
                    : "border-stone-200 bg-stone-50 hover:border-brand"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill tone={item.status}>{item.status}</StatusPill>
                  <span className="text-xs font-semibold text-stone-500">{item.category.name}</span>
                </div>
                <h3 className="mt-3 font-serif text-lg font-bold leading-7">{item.headline}</h3>
                <p className="mt-2 text-sm leading-6 text-stone-600">{item.article.source.name}</p>
              </button>
            ))
          )}
        </div>
      </section>

      <section className="rounded-lg border border-stone-200 bg-white p-5">
        {selected ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-brand">Draft editor</p>
                <h2 className="font-serif text-2xl font-bold">{selected.headline}</h2>
                <a
                  href={selected.article.originalUrl}
                  className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-stone-600"
                  target="_blank"
                  rel="noreferrer"
                >
                  {selected.article.source.name}
                  <ExternalLink size={15} />
                </a>
              </div>
              <StatusPill tone="pending">AI draft</StatusPill>
            </div>

            <form className="mt-6 space-y-5" onSubmit={(event) => event.preventDefault()}>
              <label className="block">
                <span className="text-sm font-semibold text-stone-700">Headline</span>
                <input
                  className="mt-2 h-11 w-full rounded-md border border-stone-300 bg-white px-3 text-sm outline-none focus:border-brand"
                  value={headline}
                  onChange={(event) => setHeadline(event.target.value)}
                />
                {fieldErrors.headline ? (
                  <span className="mt-1 block text-xs font-semibold text-red-700">
                    {fieldErrors.headline}
                  </span>
                ) : null}
              </label>

              <label className="block">
                <span className="text-sm font-semibold text-stone-700">Summary</span>
                <span className={`float-right text-xs font-bold ${targetClass}`}>
                  {wordCount} words / target 55-65
                </span>
                <textarea
                  className="mt-2 min-h-40 w-full rounded-md border border-stone-300 bg-white p-3 text-sm leading-6 outline-none focus:border-brand"
                  value={summary}
                  onChange={(event) => setSummary(event.target.value)}
                />
                {fieldErrors.summary ? (
                  <span className="mt-1 block text-xs font-semibold text-red-700">
                    {fieldErrors.summary}
                  </span>
                ) : null}
              </label>

              <label className="block">
                <span className="text-sm font-semibold text-stone-700">Category</span>
                <select
                  className="mt-2 h-11 w-full rounded-md border border-stone-300 bg-white px-3 text-sm outline-none focus:border-brand"
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                >
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.categoryId ? (
                  <span className="mt-1 block text-xs font-semibold text-red-700">
                    {fieldErrors.categoryId}
                  </span>
                ) : null}
              </label>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={saveDraft}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold disabled:opacity-60"
                >
                  {action === "save" ? <Loader2 className="animate-spin" size={17} /> : <Save size={17} />}
                  {action === "save" ? "Saving" : "Save"}
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={regenerateDraft}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold disabled:opacity-60"
                >
                  {action === "regenerate" ? (
                    <Loader2 className="animate-spin" size={17} />
                  ) : (
                    <RefreshCw size={17} />
                  )}
                  {action === "regenerate" ? "Working" : "Regenerate"}
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={rejectDraft}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 text-sm font-semibold text-red-700 disabled:opacity-60"
                >
                  {action === "reject" ? (
                    <Loader2 className="animate-spin" size={17} />
                  ) : (
                    <XCircle size={17} />
                  )}
                  {action === "reject" ? "Rejecting" : "Reject"}
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={publishDraft}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand px-3 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {action === "publish" ? (
                    <Loader2 className="animate-spin" size={17} />
                  ) : (
                    <Send size={17} />
                  )}
                  {action === "publish" ? "Publishing" : "Publish"}
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="grid min-h-80 place-items-center rounded-md border border-dashed border-stone-300 text-center">
            <p className="text-sm font-semibold text-stone-600">
              Ingestion চালালে এখানে editable draft দেখা যাবে।
            </p>
          </div>
        )}
      </section>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
