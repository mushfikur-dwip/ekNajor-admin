"use client";

import { useState, useTransition } from "react";
import { KeyRound } from "lucide-react";
import { Toast, type ToastState } from "@/components/ui/toast";

export function PasswordChangeForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [toast, setToast] = useState<ToastState>(null);
  const [isPending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    startTransition(async () => {
      try {
        const response = await fetch("/api/auth/change-password", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ currentPassword, newPassword })
        });

        if (!response.ok) {
          const data = (await response.json().catch(() => null)) as { error?: string } | null;
          throw new Error(data?.error ?? "Password change failed.");
        }

        setCurrentPassword("");
        setNewPassword("");
        setToast({ tone: "success", message: "Password changed." });
      } catch (error) {
        setToast({
          tone: "error",
          message: error instanceof Error ? error.message : "Password change failed."
        });
      }
    });
  }

  return (
    <section className="rounded-lg border border-stone-200 bg-white p-6">
      <div className="flex items-center gap-3">
        <KeyRound className="text-brand" size={20} />
        <h3 className="font-serif text-xl font-bold">Change password</h3>
      </div>
      <form onSubmit={submit} className="mt-5 grid gap-3 md:grid-cols-[1fr_1fr_auto]">
        <input
          type="password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          placeholder="Current password"
          className="h-11 rounded-md border border-stone-300 px-3 text-sm outline-none focus:border-brand"
        />
        <input
          type="password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          placeholder="New password"
          className="h-11 rounded-md border border-stone-300 px-3 text-sm outline-none focus:border-brand"
        />
        <button
          disabled={isPending}
          className="h-11 rounded-md bg-brand px-4 text-sm font-semibold text-white disabled:opacity-60"
        >
          Save
        </button>
      </form>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </section>
  );
}
