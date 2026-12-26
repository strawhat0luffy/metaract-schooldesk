"use client";

import React, { useEffect } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { useSchool } from "@/context/SchoolContext";
import { LATE_TIME_OPTIONS } from "@/data/seedData";
import { formatINR, formatTime12h } from "@/lib/format";

export function SalaryRulesDrawer() {
  const {
    data,
    isSalaryRulesOpen,
    setIsSalaryRulesOpen,
    updateSalaryRules,
    salarySummary,
  } = useSchool();

  useEffect(() => {
    if (!isSalaryRulesOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsSalaryRulesOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSalaryRulesOpen, setIsSalaryRulesOpen]);

  if (!isSalaryRulesOpen) return null;

  const { salaryRules } = data;
  const sampleBase = 45000;
  const sampleDaily = sampleBase / 30;
  const sampleAbsentCut =
    salaryRules.absentDayCut === "1_5_days"
      ? Math.round(sampleDaily * 1.5)
      : sampleDaily;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-slate-900/40"
      onClick={() => setIsSalaryRulesOpen(false)}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[#E2E8F0] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="salary-rules-title"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#E2E8F0] px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1B365D]/10 text-[#1B365D]">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="salary-rules-title"
                className="text-[18px] font-semibold text-[#0F172A]"
              >
                Salary Cut Rules
              </h2>
              <p className="text-[14px] text-[#64748B]">
                Changes recalculate all salaries immediately
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsSalaryRulesOpen(false)}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body — Strictly 3 clear settings */}
        <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
          {/* Rule 1: Absent Day Cut */}
          <div>
            <label className="block text-[15px] font-semibold text-[#0F172A]">
              1. Absent Day Cut
            </label>
            <p className="mt-0.5 text-[13px] text-[#64748B]">
              How much salary is cut for each unapproved absent day.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2.5">
              {(
                [
                  {
                    value: "1_day",
                    title: "1 Day Salary",
                    desc: "Standard 1-day cut (Base ÷ 30)",
                  },
                  {
                    value: "1_5_days",
                    title: "1.5 Days (Unapproved)",
                    desc: "Strict 1.5× cut to discourage unplanned absence",
                  },
                ] as const
              ).map((opt) => {
                const selected = salaryRules.absentDayCut === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      if (!selected) {
                        updateSalaryRules(
                          { absentDayCut: opt.value },
                          `Absent Day Cut → ${opt.title}`
                        );
                      }
                    }}
                    className={`flex items-start justify-between rounded-xl border px-4 py-3.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? "border-[#1B365D] bg-[#1B365D]/[0.04]"
                        : "border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <div>
                      <p className="text-[15px] font-semibold text-[#0F172A]">
                        {opt.title}
                      </p>
                      <p className="text-[13px] text-[#64748B]">{opt.desc}</p>
                    </div>
                    <div
                      className={`mt-1 h-5 w-5 shrink-0 rounded-full border-2 flex items-center justify-center ${
                        selected ? "border-[#1B365D]" : "border-[#CBD5E1]"
                      }`}
                    >
                      {selected && (
                        <div className="h-2.5 w-2.5 rounded-full bg-[#1B365D]" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rule 2: Late Coming Rule */}
          <div>
            <label className="block text-[15px] font-semibold text-[#0F172A]">
              2. Late Coming Rule
            </label>
            <p className="mt-0.5 text-[13px] text-[#64748B]">
              How many late arrivals count as one Half-Day salary cut.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2.5">
              {(
                [
                  {
                    value: "3_lates",
                    title: "3 Lates = Half-Day Cut",
                    desc: "Teacher-friendly monthly allowance",
                  },
                  {
                    value: "2_lates",
                    title: "2 Lates = Half-Day Cut",
                    desc: "Strict punctuality rule",
                  },
                ] as const
              ).map((opt) => {
                const selected = salaryRules.lateComingRule === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      if (!selected) {
                        updateSalaryRules(
                          { lateComingRule: opt.value },
                          `Late Coming Rule → ${opt.title}`
                        );
                      }
                    }}
                    className={`flex items-start justify-between rounded-xl border px-4 py-3.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? "border-[#1B365D] bg-[#1B365D]/[0.04]"
                        : "border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <div>
                      <p className="text-[15px] font-semibold text-[#0F172A]">
                        {opt.title}
                      </p>
                      <p className="text-[13px] text-[#64748B]">{opt.desc}</p>
                    </div>
                    <div
                      className={`mt-1 h-5 w-5 shrink-0 rounded-full border-2 flex items-center justify-center ${
                        selected ? "border-[#1B365D]" : "border-[#CBD5E1]"
                      }`}
                    >
                      {selected && (
                        <div className="h-2.5 w-2.5 rounded-full bg-[#1B365D]" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rule 3: Late After Time */}
          <div>
            <label
              htmlFor="late-after-time-select"
              className="block text-[15px] font-semibold text-[#0F172A]"
            >
              3. Late After Time
            </label>
            <p className="mt-0.5 text-[13px] text-[#64748B]">
              Check-in after this time is automatically marked Late.
            </p>
            <select
              id="late-after-time-select"
              value={salaryRules.lateAfterTime}
              onChange={(e) => {
                const val = e.target.value;
                updateSalaryRules(
                  { lateAfterTime: val },
                  `Late After Time → ${formatTime12h(val)}`
                );
              }}
              className="mt-3 w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-[15px] font-medium text-[#0F172A] focus:border-[#1B365D] focus:outline-none cursor-pointer"
            >
              {LATE_TIME_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Plain-English Live Example */}
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2">
            <p className="text-[13px] font-semibold uppercase tracking-wide text-[#64748B]">
              Plain-English Example
            </p>
            <p className="text-[14px] leading-relaxed text-[#334155]">
              For a teacher earning{" "}
              <span className="font-semibold tabular-nums">
                {formatINR(sampleBase)}
              </span>{" "}
              per month ({formatINR(sampleDaily)}/day), 1 unapproved absent day
              deducts{" "}
              <span className="font-semibold text-[#B91C1C] tabular-nums">
                {formatINR(sampleAbsentCut)}
              </span>
              .
            </p>
            <div className="border-t border-[#E2E8F0] pt-2 flex items-center justify-between text-[14px]">
              <span className="text-[#64748B]">
                Current December Total Cuts
              </span>
              <span className="font-semibold text-[#1B365D] tabular-nums">
                {formatINR(salarySummary.totalCuts)}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-[#E2E8F0] px-6 py-4 flex justify-end">
          <button
            type="button"
            onClick={() => setIsSalaryRulesOpen(false)}
            className="rounded-lg bg-[#1B365D] px-5 py-2 text-[15px] font-medium text-white hover:bg-[#152A4A] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
