"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Play, Plus, Power, Rss, Save } from "lucide-react";
import { StatusPill } from "@/components/ui/status-pill";
import { Toast, type ToastState } from "@/components/ui/toast";

type Category = {
  id: string;
  name: string;
};

type Source = {
  id: string;
  name: string;
  url: string;
  rssUrl: string;
  enabled: boolean;
  reliability: "ok" | "slow" | "down";
  defaultCategory: Category | null;
};

type IngestionResult = {
  sourceId: string;
  sourceName: string;
  created: number;
  skipped: number;
  skippedDuplicate: number;
  skippedShort: number;
  failed: number;
};

export function SourceManager({
  sources,
  categories
}: {
  sources: Source[];
  categories: Category[];
}) {
  const router = useRouter();
  const [toast, setToast] = useState<ToastState>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const [ingestionAction, setIngestionAction] = useState(false);
  const [ingestionResults, setIngestionResults] = useState<IngestionResult[]>([]);
  const [form, setForm] = useState({
    name: "",
    url: "",
    rssUrl: "",
    defaultCategoryId: categories[0]?.id ?? ""
  });

  function validateSource(data: typeof form) {
    const nextErrors: Record<string, string> = {};
    if (data.name.trim().length < 2) nextErrors.name = "Source name required.";
    if (!isValidUrl(data.url)) nextErrors.url = "Valid website URL required.";
    if (!isValidUrl(data.rssUrl)) nextErrors.rssUrl = "Valid RSS URL required.";
    if (!data.defaultCategoryId) nextErrors.defaultCategoryId = "Category required.";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function request(path: string, init: RequestInit) {
    const response = await fetch(path, {
      ...init,
      headers: {
        "content-type": "application/json",
        ...init.headers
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

  async function addSource(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validateSource(form)) return;

    try {
      await request("/api/admin/sources", {
        method: "POST",
        body: JSON.stringify(form)
      });
      setForm({ name: "", url: "", rssUrl: "", defaultCategoryId: categories[0]?.id ?? "" });
      setErrors({});
      refresh("Source added.");
    } catch (error) {
      setToast({ tone: "error", message: error instanceof Error ? error.message : "Add failed." });
    }
  }

  async function toggleSource(source: Source) {
    try {
      await request("/api/admin/sources", {
        method: "PATCH",
        body: JSON.stringify({ id: source.id, enabled: !source.enabled })
      });
      refresh(source.enabled ? "Source disabled." : "Source enabled.");
    } catch (error) {
      setToast({ tone: "error", message: error instanceof Error ? error.message : "Toggle failed." });
    }
  }

  async function runIngestion() {
    setIngestionAction(true);
    try {
      const response = await fetch("/api/jobs/ingest", { method: "POST" });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Ingestion failed.");
      }
      const data = (await response.json()) as { results: IngestionResult[] };
      setIngestionResults(data.results);
      const created = data.results.reduce((total, item) => total + item.created, 0);
      refresh(`Ingestion complete. ${created} new draft(s).`);
    } catch (error) {
      setToast({
        tone: "error",
        message: error instanceof Error ? error.message : "Ingestion failed."
      });
    } finally {
      setIngestionAction(false);
    }
  }

  async function saveSource(source: Source, formData: FormData) {
    const data = {
      name: String(formData.get("name") ?? ""),
      url: String(formData.get("url") ?? ""),
      rssUrl: String(formData.get("rssUrl") ?? ""),
      defaultCategoryId: String(formData.get("defaultCategoryId") ?? "")
    };

    if (!validateSource(data)) return;

    try {
      await request("/api/admin/sources", {
        method: "PATCH",
        body: JSON.stringify({ id: source.id, ...data })
      });
      refresh("Source saved.");
    } catch (error) {
      setToast({ tone: "error", message: error instanceof Error ? error.message : "Save failed." });
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-stone-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-semibold text-brand">RSS Sources</p>
            <h2 className="font-serif text-2xl font-bold">Source management</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
              MVP-তে ৫-১০টি trusted RSS source দিয়ে ingestion pipeline test করা হবে।
            </p>
          </div>
          <button
            type="button"
            onClick={runIngestion}
            disabled={ingestionAction || isPending}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white disabled:opacity-60"
          >
            {ingestionAction ? <Loader2 className="animate-spin" size={17} /> : <Play size={17} />}
            {ingestionAction ? "Running" : "Run ingestion"}
          </button>
        </div>

        {ingestionResults.length > 0 ? (
          <div className="mt-5 overflow-hidden rounded-md border border-stone-200">
            <div className="grid grid-cols-[1.4fr_0.55fr_0.55fr_0.55fr_0.55fr_0.55fr] bg-stone-50 px-4 py-2 text-xs font-bold uppercase tracking-wide text-stone-500">
              <span>Source</span>
              <span>Created</span>
              <span>Skipped</span>
              <span>Duplicate</span>
              <span>Short</span>
              <span>Failed</span>
            </div>
            {ingestionResults.map((item) => (
              <div
                key={item.sourceId}
                className="grid grid-cols-[1.4fr_0.55fr_0.55fr_0.55fr_0.55fr_0.55fr] border-t border-stone-100 px-4 py-3 text-sm"
              >
                <span className="font-semibold">{item.sourceName}</span>
                <span>{item.created}</span>
                <span>{item.skipped}</span>
                <span>{item.skippedDuplicate}</span>
                <span>{item.skippedShort}</span>
                <span className={item.failed > 0 ? "font-semibold text-red-700" : ""}>
                  {item.failed}
                </span>
              </div>
            ))}
          </div>
        ) : null}

        <form onSubmit={addSource} className="mt-6 grid gap-3 lg:grid-cols-[1fr_1fr_1.2fr_0.8fr_auto]">
          <FieldError label="Name" error={errors.name}>
            <input
              className="h-11 w-full rounded-md border border-stone-300 px-3 text-sm outline-none focus:border-brand"
              value={form.name}
              onChange={(event) => setForm((value) => ({ ...value, name: event.target.value }))}
              placeholder="প্রথম আলো"
            />
          </FieldError>
          <FieldError label="Website" error={errors.url}>
            <input
              className="h-11 w-full rounded-md border border-stone-300 px-3 text-sm outline-none focus:border-brand"
              value={form.url}
              onChange={(event) => setForm((value) => ({ ...value, url: event.target.value }))}
              placeholder="https://example.com"
            />
          </FieldError>
          <FieldError label="RSS URL" error={errors.rssUrl}>
            <input
              className="h-11 w-full rounded-md border border-stone-300 px-3 text-sm outline-none focus:border-brand"
              value={form.rssUrl}
              onChange={(event) => setForm((value) => ({ ...value, rssUrl: event.target.value }))}
              placeholder="https://example.com/feed"
            />
          </FieldError>
          <FieldError label="Category" error={errors.defaultCategoryId}>
            <select
              className="h-11 w-full rounded-md border border-stone-300 bg-white px-3 text-sm outline-none focus:border-brand"
              value={form.defaultCategoryId}
              onChange={(event) =>
                setForm((value) => ({ ...value, defaultCategoryId: event.target.value }))
              }
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </FieldError>
          <button
            type="submit"
            disabled={isPending}
            className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white disabled:opacity-60 lg:mt-6"
          >
            <Plus size={17} />
            Add
          </button>
        </form>
      </section>

      <section className="overflow-hidden rounded-lg border border-stone-200 bg-white">
        <div className="hidden grid-cols-[1.1fr_1fr_1.2fr_0.7fr_0.8fr_0.6fr] gap-4 border-b border-stone-200 bg-stone-50 px-5 py-3 text-xs font-bold uppercase tracking-wide text-stone-500 lg:grid">
          <span>Source</span>
          <span>Website</span>
          <span>RSS URL</span>
          <span>Category</span>
          <span>Status</span>
          <span>Action</span>
        </div>
        {sources.length === 0 ? (
          <p className="p-5 text-sm text-stone-600">কোনো source নেই। ওপরের form থেকে যোগ করুন।</p>
        ) : (
          sources.map((source) => (
            <form
              key={source.id}
              action={(formData) => void saveSource(source, formData)}
              className="grid grid-cols-1 gap-4 border-b border-stone-100 px-5 py-4 last:border-b-0 lg:grid-cols-[1.1fr_1fr_1.2fr_0.7fr_0.8fr_0.6fr] lg:items-start"
            >
              <div className="flex items-start gap-3">
                <div className="mt-1 grid size-10 shrink-0 place-items-center rounded-md bg-stone-100 text-brand">
                  <Rss size={18} />
                </div>
                <input
                  name="name"
                  className="h-11 w-full rounded-md border border-stone-300 px-3 text-sm font-semibold outline-none focus:border-brand"
                  defaultValue={source.name}
                />
              </div>
              <input
                name="url"
                className="h-11 w-full rounded-md border border-stone-300 px-3 text-sm outline-none focus:border-brand"
                defaultValue={source.url}
              />
              <input
                name="rssUrl"
                className="h-11 w-full rounded-md border border-stone-300 px-3 text-sm outline-none focus:border-brand"
                defaultValue={source.rssUrl}
              />
              <select
                name="defaultCategoryId"
                className="h-11 w-full rounded-md border border-stone-300 bg-white px-3 text-sm outline-none focus:border-brand"
                defaultValue={source.defaultCategory?.id ?? categories[0]?.id}
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <StatusPill tone={source.reliability}>{source.reliability}</StatusPill>
                <span className="text-xs font-semibold text-stone-500">
                  {source.enabled ? "Enabled" : "Disabled"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold disabled:opacity-60"
                >
                  <Save size={16} />
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => toggleSource(source)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold disabled:opacity-60"
                >
                  <Power size={16} />
                </button>
              </div>
            </form>
          ))
        )}
      </section>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

function FieldError({
  label,
  error,
  children
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-500">
        {label}
      </span>
      {children}
      {error ? <span className="mt-1 block text-xs font-semibold text-red-700">{error}</span> : null}
    </label>
  );
}

function isValidUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
