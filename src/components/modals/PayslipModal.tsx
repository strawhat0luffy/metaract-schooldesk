"use client";

import React, { useEffect } from "react";
import { Printer, X } from "lucide-react";
import { useSchool } from "@/context/SchoolContext";
import {
  DEMO_MONTH_LABEL,
  formatINR,
  numberToIndianWords,
} from "@/lib/format";

export function PayslipModal() {
  const { data, activePayslipStaffId, closePayslipModal, salaryBreakdowns } =
    useSchool();

  useEffect(() => {
    if (!activePayslipStaffId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePayslipModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePayslipStaffId, closePayslipModal]);

  if (!activePayslipStaffId) return null;
  const breakdown = salaryBreakdowns[activePayslipStaffId];
  if (!breakdown) return null;

  const totalWorkingDays =
    breakdown.totalPresent +
    breakdown.totalLate +
    breakdown.totalHalfDay +
    breakdown.totalAbsent;

  const paidDays = Math.max(
    0,
    totalWorkingDays -
      breakdown.totalAbsent -
      breakdown.totalHalfDay * 0.5 -
      breakdown.lateCutDays -
      breakdown.unpaidLeaveDays
  );

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="print-only-container fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/45 p-4"
      onClick={closePayslipModal}
    >
      <div
        className="print-sheet my-auto w-full max-w-2xl rounded-xl border border-[#E2E8F0] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="payslip-title"
      >
        {/* Top Action Bar (Hidden in Print) */}
        <div className="no-print flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3.5 rounded-t-xl">
          <span className="text-[14px] font-semibold text-[#1B365D]">
            Official Salary Slip Preview
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B365D] px-4 py-2 text-[14px] font-medium text-white hover:bg-[#152A4A] cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Print Payslip
            </button>
            <button
              type="button"
              onClick={closePayslipModal}
              aria-label="Close payslip"
              className="rounded-lg p-2 text-[#64748B] hover:bg-slate-200/70 hover:text-[#0F172A] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Salary Slip Content */}
        <div className="p-7 text-[#0F172A]">
          {/* School Header */}
          <div className="border-b-2 border-[#1B365D] pb-4 text-center">
            <h2
              id="payslip-title"
              className="text-[20px] font-bold tracking-tight text-[#1B365D]"
            >
              {data.schoolName}
            </h2>
            <p className="mt-1 text-[13px] font-medium uppercase tracking-widest text-[#64748B]">
              Staff Salary Slip • {DEMO_MONTH_LABEL}
            </p>
          </div>

          {/* Staff Metadata */}
          <div className="mt-5 grid grid-cols-2 gap-y-2.5 gap-x-6 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-5 py-4 text-[14px]">
            <div className="flex justify-between">
              <span className="text-[#64748B]">Staff Name</span>
              <span className="font-semibold text-[#0F172A]">
                {breakdown.staffName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Designation</span>
              <span className="font-medium text-[#334155]">
                {breakdown.role}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Recorded Days</span>
              <span className="font-medium text-[#334155] tabular-nums">
                {totalWorkingDays} days ({breakdown.totalPresent}P ·{" "}
                {breakdown.totalLate}L · {breakdown.totalAbsent}A)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Paid Days</span>
              <span className="font-semibold text-[#0F172A] tabular-nums">
                {paidDays} / {totalWorkingDays} days
              </span>
            </div>
          </div>

          {/* Earnings vs Deductions Table */}
          <div className="mt-5 overflow-hidden rounded-lg border border-[#E2E8F0]">
            <table className="w-full border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-left text-[#475569]">
                  <th className="px-4 py-3 font-semibold">Earnings</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Amount (₹)
                  </th>
                  <th className="border-l border-[#E2E8F0] px-4 py-3 font-semibold">
                    Attendance Deductions
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Amount (₹)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                <tr>
                  <td className="px-4 py-3 text-[#334155]">
                    Basic Monthly Salary (30 days)
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">
                    {formatINR(breakdown.baseSalary)}
                  </td>
                  <td className="border-l border-[#E2E8F0] px-4 py-3 text-[#334155]">
                    Absent Cuts ({breakdown.totalAbsent} day
                    {breakdown.totalAbsent === 1 ? "" : "s"} ×{" "}
                    {breakdown.absentMultiplier})
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">
                    {breakdown.absentCutAmount > 0
                      ? `-${formatINR(breakdown.absentCutAmount)}`
                      : "₹0"}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-[#64748B] text-[13px]">
                    Per-Day Rate: {formatINR(breakdown.baseSalary)} ÷ 30
                  </td>
                  <td className="px-4 py-3 text-right text-[#64748B] text-[13px] tabular-nums">
                    {formatINR(breakdown.dailyRate)}/day
                  </td>
                  <td className="border-l border-[#E2E8F0] px-4 py-3 text-[#334155]">
                    Late Arrival Cuts ({breakdown.totalLate} lates,{" "}
                    {breakdown.lateThreshold}:1 rule)
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">
                    {breakdown.lateCutAmount > 0
                      ? `-${formatINR(breakdown.lateCutAmount)}`
                      : "₹0"}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3"></td>
                  <td className="px-4 py-3"></td>
                  <td className="border-l border-[#E2E8F0] px-4 py-3 text-[#334155]">
                    Approved Unpaid Leaves ({breakdown.unpaidLeaveDays} day
                    {breakdown.unpaidLeaveDays === 1 ? "" : "s"})
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">
                    {breakdown.unpaidLeaveCutAmount > 0
                      ? `-${formatINR(breakdown.unpaidLeaveCutAmount)}`
                      : "₹0"}
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[#1B365D]/25 bg-[#F8FAFC] font-semibold">
                  <td className="px-4 py-3 text-[#0F172A]">Gross Earnings</td>
                  <td className="px-4 py-3 text-right text-[#0F172A] tabular-nums">
                    {formatINR(breakdown.baseSalary)}
                  </td>
                  <td className="border-l border-[#E2E8F0] px-4 py-3 text-[#0F172A]">
                    Total Deductions
                  </td>
                  <td className="px-4 py-3 text-right text-[#B91C1C] tabular-nums">
                    {breakdown.totalDeduction > 0
                      ? `-${formatINR(breakdown.totalDeduction)}`
                      : "₹0"}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Net Payable Block */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#1B365D]/25 bg-[#1B365D]/[0.04] px-5 py-4">
            <div>
              <p className="text-[13px] font-semibold uppercase tracking-wider text-[#64748B]">
                Net Salary Payable
              </p>
              <p className="mt-0.5 text-[14px] font-medium text-[#334155]">
                {numberToIndianWords(breakdown.netPayable)}
              </p>
            </div>
            <p className="text-[24px] font-bold text-[#1B365D] tabular-nums">
              {formatINR(breakdown.netPayable)}
            </p>
          </div>

          {/* Signature Lines */}
          <div className="mt-10 grid grid-cols-2 gap-8 pt-4 text-center text-[13px] text-[#475569]">
            <div>
              <div className="mx-auto w-48 border-t border-[#94A3B8] pt-2">
                Office Clerk / Accounts
              </div>
            </div>
            <div>
              <div className="mx-auto w-48 border-t border-[#94A3B8] pt-2 font-medium text-[#1B365D]">
                {data.principalName}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
