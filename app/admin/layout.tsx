import Link from "next/link";
import { BarChart3, FileText, Newspaper, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";

const navItems = [
  { href: "/admin", label: "ওভারভিউ", icon: BarChart3 },
  { href: "/admin/queue", label: "রিভিউ কিউ", icon: FileText },
  { href: "/admin/sources", label: "সোর্স", icon: Newspaper }
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-paper">
      <aside className="fixed inset-y-0 left-0 hidden w-72 border-r border-stone-200 bg-white px-5 py-6 lg:block">
        <Link href="/admin" className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-lg bg-brand text-xl font-bold text-white">
            এ
          </div>
          <div>
            <p className="font-serif text-2xl font-bold leading-none">এক নজর</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-stone-500">
              Admin Console
            </p>
          </div>
        </Link>

        <nav className="mt-10 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex h-11 items-center gap-3 rounded-md px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 hover:text-ink"
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-6 left-5 right-5 rounded-md border border-stone-200 bg-stone-50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-stone-800">
            <ShieldCheck size={17} />
            Editorial safeguard
          </div>
          <p className="mt-2 text-xs leading-5 text-stone-600">
            AI draft কখনো human approval ছাড়া publish হবে না।
          </p>
        </div>
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-10 border-b border-stone-200 bg-paper/95 px-4 py-4 backdrop-blur md:px-8">
          <div className="mx-auto flex max-w-6xl items-center justify-between">
            <Link href="/admin" className="flex items-center gap-3 lg:hidden">
              <div className="grid size-10 place-items-center rounded-lg bg-brand text-lg font-bold text-white">
                এ
              </div>
              <span className="font-serif text-xl font-bold">এক নজর</span>
            </Link>
            <div className="hidden lg:block">
              <p className="text-sm font-semibold text-stone-500">ekNojor MVP</p>
              <h1 className="font-serif text-2xl font-bold">Admin Console</h1>
            </div>
            {user ? (
              <form action="/api/auth/logout" method="post">
                <button className="rounded-md border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800">
                  Logout
                </button>
              </form>
            ) : (
              <Link
                href="/admin/login"
                className="rounded-md border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800"
              >
                Login
              </Link>
            )}
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8 md:px-8">{children}</main>
      </div>
    </div>
  );
}
