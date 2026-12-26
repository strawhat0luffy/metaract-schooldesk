"use client";

import React, { useEffect } from "react";
import { History, ShieldCheck, X } from "lucide-react";
import { useSchool } from "@/context/SchoolContext";
import { ChangeCategory } from "@/types/school";

function getCategoryBadgeStyle(category: ChangeCategory): string {
  switch (category) {
    case "Attendance":
      return "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]";
    case "Salary Rules":
      return "border-[#CBD5E1] bg-[#F1F5F9] text-[#1B365D]";
    case "Leave":
      return "border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]";
    case "Fees":
      return "border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]";
    case "Class Attendance":
      return "border-[#CBD5E1] bg-[#F8FAFC] text-[#334155]";
    case "Substitute":
      return "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]";
    default:
      return "border-[#CBD5E1] bg-[#F8FAFC] text-[#334155]";
  }
}

export function ChangeHistoryDrawer() {
  const { data, isChangeHistoryOpen, setIsChangeHistoryOpen } = useSchool();

  useEffect(() => {
    if (!isChangeHistoryOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsChangeHistoryOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isChangeHistoryOpen, setIsChangeHistoryOpen]);

  if (!isChangeHistoryOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-slate-900/40"
      onClick={() => setIsChangeHistoryOpen(false)}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-l border-[#E2E8F0] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-history-title"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#E2E8F0] px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1B365D]/10 text-[#1B365D]">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="change-history-title"
                className="text-[18px] font-semibold text-[#0F172A]"
              >
                Change History
              </h2>
              <p className="text-[14px] text-[#64748B]">
                Complete time-stamped log of every edit
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsChangeHistoryOpen(false)}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Reassurance strip */}
        <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3">
          <div className="flex items-center gap-2 text-[13px] text-[#475569]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#15803D]" />
            <span>
              Every attendance mark, rule change, leave decision, and fee receipt is permanently logged so nothing can be changed secretly.
            </span>
          </div>
        </div>

        {/* Entries */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="space-y-3.5">
            {data.changeHistory.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-[#E2E8F0] bg-white p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13px] font-medium text-[#64748B] tabular-nums">
                    {entry.timestamp}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${getCategoryBadgeStyle(
                      entry.category
                    )}`}
                  >
                    {entry.category}
                  </span>
                </div>
                <p className="mt-2 text-[15px] font-medium leading-snug text-[#0F172A]">
                  {entry.summary}
                </p>
                <p className="mt-1.5 text-[13px] text-[#64748B]">
                  By{" "}
                  <span className="font-medium text-[#334155]">
                    {entry.actor}
                  </span>{" "}
                  ({entry.actorRole})
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-[#E2E8F0] px-6 py-4 flex items-center justify-between">
          <span className="text-[13px] text-[#64748B] tabular-nums">
            {data.changeHistory.length} recorded entries
          </span>
          <button
            type="button"
            onClick={() => setIsChangeHistoryOpen(false)}
            className="rounded-lg border border-[#E2E8F0] bg-white px-5 py-2 text-[15px] font-medium text-[#334155] hover:bg-slate-50 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
