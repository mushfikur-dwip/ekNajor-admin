"use client";

import { X } from "lucide-react";

type ToastTone = "success" | "error" | "info";

export type ToastState = {
  message: string;
  tone: ToastTone;
} | null;

const toneClasses: Record<ToastTone, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  error: "border-red-200 bg-red-50 text-red-800",
  info: "border-stone-200 bg-white text-stone-800"
};

export function Toast({
  toast,
  onClose
}: {
  toast: ToastState;
  onClose: () => void;
}) {
  if (!toast) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm">
      <div className={`flex items-start gap-3 rounded-md border px-4 py-3 shadow-lg ${toneClasses[toast.tone]}`}>
        <p className="text-sm font-semibold leading-5">{toast.message}</p>
        <button
          type="button"
          onClick={onClose}
          className="grid size-6 shrink-0 place-items-center rounded-md hover:bg-black/5"
          aria-label="Close toast"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
