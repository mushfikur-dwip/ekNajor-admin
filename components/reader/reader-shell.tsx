import Link from "next/link";

export function ReaderShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 md:px-6">
          <Link href="/" className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-lg bg-brand text-lg font-bold text-white">
              এ
            </div>
            <div>
              <p className="font-serif text-xl font-bold leading-none">এক নজর</p>
              <p className="mt-1 text-xs font-semibold text-stone-500">এক নজরে সব খবর</p>
            </div>
          </Link>
          <Link
            href="/admin"
            className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-stone-700"
          >
            Admin
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 md:px-6">{children}</main>
    </div>
  );
}
