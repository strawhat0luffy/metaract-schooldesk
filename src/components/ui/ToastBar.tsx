"use client";

import React from "react";
import { RotateCcw, X } from "lucide-react";
import { useSchool } from "@/context/SchoolContext";

export function ToastBar() {
  const { toast, undoToast, dismissToast } = useSchool();

  if (!toast) return null;

  return (
    <div
      className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-xl"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-4 rounded-xl border border-[#1B365D] bg-[#1B365D] px-5 py-3.5 text-white shadow-lg">
        <p className="text-[15px] font-medium leading-snug text-white">
          {toast.text}
        </p>
        <div className="flex shrink-0 items-center gap-2">
          {toast.canUndo && (
            <button
              type="button"
              onClick={undoToast}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-[14px] font-semibold text-[#1B365D] transition-colors hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Undo
            </button>
          )}
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Close notification"
            className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
