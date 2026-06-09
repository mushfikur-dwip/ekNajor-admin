import { clsx } from "clsx";

type StatusPillProps = {
  tone: "pending" | "published" | "rejected" | "ok" | "slow" | "down";
  children: React.ReactNode;
};

const tones: Record<StatusPillProps["tone"], string> = {
  pending: "bg-amber-100 text-amber-800 ring-amber-200",
  published: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  rejected: "bg-stone-200 text-stone-700 ring-stone-300",
  ok: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  slow: "bg-amber-100 text-amber-800 ring-amber-200",
  down: "bg-red-100 text-red-800 ring-red-200"
};

export function StatusPill({ tone, children }: StatusPillProps) {
  return (
    <span
      className={clsx(
        "inline-flex h-7 items-center rounded-full px-3 text-xs font-semibold ring-1",
        tones[tone]
      )}
    >
      {children}
    </span>
  );
}
