import Link from "next/link";
import { LogIn } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/admin");
  const params = await searchParams;

  return (
    <div className="mx-auto flex min-h-[calc(100vh-96px)] max-w-md items-center">
      <section className="w-full rounded-lg border border-stone-200 bg-white p-6">
        <p className="text-sm font-semibold text-brand">Admin access</p>
        <h2 className="mt-2 font-serif text-3xl font-bold">Login</h2>
        <p className="mt-3 text-sm leading-6 text-stone-600">
          Auth implementation পরের ধাপে database-backed session দিয়ে যুক্ত হবে।
        </p>
        {params.error ? (
          <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
            Email বা password ঠিক নয়।
          </p>
        ) : null}

        <form action="/api/auth/login" method="post" className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm font-semibold text-stone-700">Email</span>
            <input
              name="email"
              type="email"
              placeholder="admin@eknojor.com"
              className="mt-2 h-11 w-full rounded-md border border-stone-300 px-3 text-sm outline-none focus:border-brand"
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-stone-700">Password</span>
            <input
              name="password"
              type="password"
              className="mt-2 h-11 w-full rounded-md border border-stone-300 px-3 text-sm outline-none focus:border-brand"
            />
          </label>
          <button
            type="submit"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white"
          >
            <LogIn size={17} />
            Login
          </button>
        </form>

        <Link href="/admin" className="mt-5 block text-center text-sm font-semibold text-stone-600">
          Back to overview
        </Link>
      </section>
    </div>
  );
}
