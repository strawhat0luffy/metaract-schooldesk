"use client";

import React, { useEffect } from "react";
import { Calculator, X } from "lucide-react";
import { useSchool } from "@/context/SchoolContext";
import { formatINR } from "@/lib/format";

export function SalaryMathModal() {
  const { data, activeMathStaffId, closeMathModal, salaryBreakdowns } =
    useSchool();

  useEffect(() => {
    if (!activeMathStaffId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMathModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeMathStaffId, closeMathModal]);

  if (!activeMathStaffId) return null;
  const breakdown = salaryBreakdowns[activeMathStaffId];
  if (!breakdown) return null;

  const absentRuleText =
    data.salaryRules.absentDayCut === "1_5_days"
      ? "1.5 Days Salary (Unapproved)"
      : "1 Day Salary";
  const lateRuleText =
    data.salaryRules.lateComingRule === "2_lates"
      ? "2 Lates = Half-Day Cut"
      : "3 Lates = Half-Day Cut";

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onClick={closeMathModal}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-[#E2E8F0] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="salary-math-title"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#E2E8F0] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1B365D]/10 text-[#1B365D]">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="salary-math-title"
                className="text-[18px] font-semibold text-[#0F172A]"
              >
                Salary Deduction Breakdown
              </h2>
              <p className="text-[14px] text-[#64748B]">
                {breakdown.staffName} · {breakdown.role}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeMathModal}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 px-6 py-5">
          {/* Exact Plain-English Formula Banner */}
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
            <p className="text-[13px] font-medium uppercase tracking-wide text-[#64748B]">
              Exact Calculation
            </p>
            <p className="mt-1 text-[15px] font-semibold text-[#1B365D] tabular-nums">
              {breakdown.formulaHeadline}
            </p>
          </div>

          {/* Line-by-line arithmetic */}
          <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0]">
            <div className="flex items-center justify-between px-4 py-3 text-[15px]">
              <span className="text-[#334155]">Monthly Base Salary</span>
              <span className="font-semibold text-[#0F172A] tabular-nums">
                {formatINR(breakdown.baseSalary)}
              </span>
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-[14px] bg-[#F8FAFC]/60">
              <span className="text-[#64748B]">Per-Day Rate (÷ 30 days)</span>
              <span className="font-medium text-[#334155] tabular-nums">
                {formatINR(breakdown.dailyRate)} / day ({formatINR(breakdown.halfDayRate)} half-day)
              </span>
            </div>

            {/* Absent Cut */}
            <div className="flex items-start justify-between gap-4 px-4 py-3 text-[15px]">
              <div>
                <p className="font-medium text-[#334155]">
                  Absent Days ({breakdown.totalAbsent} day
                  {breakdown.totalAbsent === 1 ? "" : "s"})
                </p>
                <p className="text-[13px] text-[#64748B]">
                  Rule: {absentRuleText}
                  {breakdown.totalAbsent > 0 &&
                    ` · ${breakdown.totalAbsent} × ${breakdown.absentMultiplier} day = ${breakdown.absentCutDays} day`}
                </p>
              </div>
              <span
                className={`shrink-0 font-semibold tabular-nums ${
                  breakdown.absentCutAmount > 0
                    ? "text-[#B91C1C]"
                    : "text-[#64748B]"
                }`}
              >
                {breakdown.absentCutAmount > 0
                  ? `-${formatINR(breakdown.absentCutAmount)}`
                  : "₹0"}
              </span>
            </div>

            {/* Late Arrival Cut */}
            <div className="flex items-start justify-between gap-4 px-4 py-3 text-[15px]">
              <div>
                <p className="font-medium text-[#334155]">
                  Late Arrivals ({breakdown.totalLate} late
                  {breakdown.totalLate === 1 ? "" : "s"})
                </p>
                <p className="text-[13px] text-[#64748B]">
                  Rule: {lateRuleText}
                  {breakdown.lateHalfDayCount > 0
                    ? ` · ${breakdown.lateHalfDayCount} half-day cut`
                    : ` · ${Math.max(0, breakdown.lateThreshold - (breakdown.totalLate % breakdown.lateThreshold))} more late(s) for half-day cut`}
                </p>
              </div>
              <span
                className={`shrink-0 font-semibold tabular-nums ${
                  breakdown.lateCutAmount > 0
                    ? "text-[#B45309]"
                    : "text-[#64748B]"
                }`}
              >
                {breakdown.lateCutAmount > 0
                  ? `-${formatINR(breakdown.lateCutAmount)}`
                  : "₹0"}
              </span>
            </div>

            {/* Half-Day & Approved Unpaid Leaves if any */}
            {breakdown.totalHalfDay > 0 && (
              <div className="flex items-center justify-between px-4 py-3 text-[15px]">
                <span className="font-medium text-[#334155]">
                  Half-Day Attendance ({breakdown.totalHalfDay})
                </span>
                <span className="font-semibold text-[#B45309] tabular-nums">
                  -{formatINR(breakdown.halfDayCutAmount)}
                </span>
              </div>
            )}

            {breakdown.unpaidLeaveDays > 0 && (
              <div className="flex items-start justify-between gap-4 px-4 py-3 text-[15px]">
                <div>
                  <p className="font-medium text-[#334155]">
                    Approved Unpaid Leave ({breakdown.unpaidLeaveDays} day
                    {breakdown.unpaidLeaveDays === 1 ? "" : "s"})
                  </p>
                  <p className="text-[13px] text-[#64748B]">
                    Approved by Principal with salary cut
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-[#B91C1C] tabular-nums">
                  -{formatINR(breakdown.unpaidLeaveCutAmount)}
                </span>
              </div>
            )}
          </div>

          {/* Summary Footer Box */}
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 space-y-2">
            <div className="flex items-center justify-between text-[15px]">
              <span className="font-medium text-[#334155]">
                Total Salary Deduction ({breakdown.totalCutDays} day
                {breakdown.totalCutDays === 1 ? "" : "s"})
              </span>
              <span
                className={`font-semibold tabular-nums ${
                  breakdown.totalDeduction > 0
                    ? "text-[#B91C1C]"
                    : "text-[#15803D]"
                }`}
              >
                {breakdown.totalDeduction > 0
                  ? `-${formatINR(breakdown.totalDeduction)}`
                  : "₹0"}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-2 text-[16px]">
              <span className="font-semibold text-[#0F172A]">
                Net Payable (December 2026)
              </span>
              <span className="text-[18px] font-bold text-[#1B365D] tabular-nums">
                {formatINR(breakdown.netPayable)}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-[#E2E8F0] px-6 py-3.5">
          <button
            type="button"
            onClick={closeMathModal}
            className="rounded-lg bg-[#1B365D] px-5 py-2 text-[15px] font-medium text-white hover:bg-[#152A4A] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
