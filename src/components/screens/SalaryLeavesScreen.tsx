"use client";

import React from "react";
import { Check, FileText, X } from "lucide-react";
import { useSchool } from "@/context/SchoolContext";
import { DEMO_MONTH_LABEL, formatDateRange, formatINR } from "@/lib/format";
import { LeaveStatus } from "@/types/school";

function getLeaveStatusPill(status: LeaveStatus): string {
  switch (status) {
    case "Pending":
      return "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]";
    case "Approved (Paid)":
      return "border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]";
    case "Approved (Cut Salary)":
      return "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]";
    case "Rejected":
      return "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]";
  }
}

export function SalaryLeavesScreen() {
  const {
    data,
    salaryTab,
    setSalaryTab,
    salarySummary,
    salaryBreakdowns,
    pendingLeavesCount,
    highlightedLeaveId,
    clearHighlightedLeave,
    openMathModal,
    openPayslipModal,
    decideLeaveRequest,
  } = useSchool();

  return (
    <div className="space-y-6">
      {/* Header + 2 Clean Tabs */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#0F172A]">
            Salary &amp; Leaves
          </h1>
          <p className="mt-0.5 text-[15px] text-[#64748B]">
            {DEMO_MONTH_LABEL} payroll and teacher leave approvals
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-white p-1">
          <button
            type="button"
            onClick={() => setSalaryTab("sheet")}
            className={`rounded-lg px-4 py-2 text-[15px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              salaryTab === "sheet"
                ? "bg-[#1B365D] text-white"
                : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            Monthly Salary Sheet
          </button>
          <button
            type="button"
            onClick={() => {
              setSalaryTab("leaves");
              clearHighlightedLeave();
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-[15px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              salaryTab === "leaves"
                ? "bg-[#1B365D] text-white"
                : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            Leave Requests
            {pendingLeavesCount > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-[12px] font-semibold tabular-nums ${
                  salaryTab === "leaves"
                    ? "bg-white text-[#1B365D]"
                    : "bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]"
                }`}
              >
                {pendingLeavesCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* TAB 1: Monthly Salary Sheet */}
      {salaryTab === "sheet" && (
        <div className="space-y-5">
          {/* Top Summary Bar */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 sm:grid-cols-3">
            <div>
              <p className="text-[14px] font-medium text-[#64748B]">
                Total Gross Payroll
              </p>
              <p className="mt-1 text-[24px] font-bold text-[#0F172A] tabular-nums">
                {formatINR(salarySummary.totalGross)}
              </p>
              <p className="text-[13px] text-[#64748B] tabular-nums">
                {data.staff.length} active staff members
              </p>
            </div>
            <div className="sm:border-l sm:border-[#E2E8F0] sm:pl-5">
              <p className="text-[14px] font-medium text-[#64748B]">
                Total Salary Cuts
              </p>
              <p className="mt-1 text-[24px] font-bold text-[#B91C1C] tabular-nums">
                {salarySummary.totalCuts > 0
                  ? `-${formatINR(salarySummary.totalCuts)}`
                  : "₹0"}
              </p>
              <p className="text-[13px] text-[#64748B] tabular-nums">
                across {salarySummary.staffWithCutsCount} staff
              </p>
            </div>
            <div className="sm:border-l sm:border-[#E2E8F0] sm:pl-5">
              <p className="text-[14px] font-medium text-[#64748B]">
                Net Payable This Month
              </p>
              <p className="mt-1 text-[24px] font-bold text-[#1B365D] tabular-nums">
                {formatINR(salarySummary.totalNetPayable)}
              </p>
              <p className="text-[13px] text-[#15803D] font-medium">
                Ready for bank transfer
              </p>
            </div>
          </div>

          {/* Clean 6-Column Salary Table */}
          <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[13px] font-semibold uppercase tracking-wide text-[#475569]">
                  <th className="px-5 py-3.5">Staff Name</th>
                  <th className="px-3 py-3.5 text-right whitespace-nowrap">
                    Monthly Salary
                  </th>
                  <th className="px-3 py-3.5 whitespace-nowrap">
                    Absent / Late Cuts
                  </th>
                  <th className="px-3 py-3.5 text-right whitespace-nowrap">
                    Deduction (₹)
                  </th>
                  <th className="px-3 py-3.5 text-right whitespace-nowrap">
                    Net Payable (₹)
                  </th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">
                    Payslip
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {data.staff.map((member) => {
                  const b = salaryBreakdowns[member.id];
                  const cutSummaryParts: string[] = [];
                  if (b.totalAbsent > 0)
                    cutSummaryParts.push(`${b.totalAbsent}A`);
                  if (b.totalHalfDay > 0)
                    cutSummaryParts.push(`${b.totalHalfDay}HD`);
                  if (b.totalLate > 0)
                    cutSummaryParts.push(`${b.totalLate}L`);
                  if (b.unpaidLeaveDays > 0)
                    cutSummaryParts.push(`${b.unpaidLeaveDays}UL`);

                  return (
                    <tr
                      key={member.id}
                      className="min-h-[60px] hover:bg-[#F8FAFC]/70"
                    >
                      <td className="px-5 py-3.5">
                        <p className="text-[15px] font-semibold text-[#0F172A]">
                          {member.name}
                        </p>
                        <p className="text-[13px] text-[#64748B]">
                          {member.role}
                        </p>
                      </td>

                      <td className="px-3 py-3.5 text-right text-[15px] text-[#334155] tabular-nums whitespace-nowrap">
                        {formatINR(b.baseSalary)}
                      </td>

                      <td className="px-3 py-3.5 whitespace-nowrap">
                        {b.totalCutDays > 0 ? (
                          <div>
                            <span className="text-[14px] font-semibold text-[#0F172A] tabular-nums">
                              {b.totalCutDays} day
                              {b.totalCutDays === 1 ? "" : "s"}
                            </span>
                            <p className="text-[12px] text-[#64748B] tabular-nums">
                              {cutSummaryParts.join(" · ")}
                            </p>
                          </div>
                        ) : (
                          <span className="text-[14px] text-[#15803D] font-medium">
                            Full Attendance
                            {b.totalLate > 0 ? ` (${b.totalLate}L)` : ""}
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3.5 text-right whitespace-nowrap">
                        {b.totalDeduction > 0 ? (
                          <button
                            type="button"
                            onClick={() => openMathModal(member.id)}
                            title="Click to view exact math breakdown"
                            className="inline-flex items-center rounded-md px-2 py-0.5 text-[15px] font-semibold text-[#B91C1C] underline decoration-[#B91C1C]/40 underline-offset-4 hover:bg-[#FEF2F2] hover:decoration-[#B91C1C] tabular-nums cursor-pointer"
                          >
                            -{formatINR(b.totalDeduction)}
                          </button>
                        ) : (
                          <span className="px-2 text-[15px] text-[#64748B] tabular-nums">
                            ₹0
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3.5 text-right text-[15px] font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                        {formatINR(b.netPayable)}
                      </td>

                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openPayslipModal(member.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-[13px] font-medium text-[#1B365D] hover:bg-[#F8FAFC] cursor-pointer"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          View Payslip
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Leave Requests */}
      {salaryTab === "leaves" && (
        <div className="space-y-4">
          {data.leaveRequests.map((leave) => {
            const staffMember = data.staff.find(
              (s) => s.id === leave.staffId
            );
            const dailyRate = staffMember ? staffMember.monthlySalary / 30 : 0;
            const estCut = Math.round(dailyRate * leave.days);
            const isHighlighted = highlightedLeaveId === leave.id;

            return (
              <div
                key={leave.id}
                className={`rounded-xl border bg-white p-5 transition-colors ${
                  isHighlighted
                    ? "border-[#1B365D] ring-2 ring-[#1B365D]/15"
                    : "border-[#E2E8F0]"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-[17px] font-semibold text-[#0F172A]">
                        {leave.staffName}
                      </h3>
                      <span className="text-[14px] text-[#64748B]">
                        {leave.staffRole}
                      </span>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[13px] font-semibold ${getLeaveStatusPill(
                        leave.status
                      )}`}
                    >
                      {leave.status}
                    </span>
                  </div>

                  <p className="text-[15px] font-medium text-[#334155]">
                    {formatDateRange(leave.startDate, leave.endDate)}{" "}
                    <span className="font-normal text-[#64748B] tabular-nums">
                      ({leave.days} day{leave.days > 1 ? "s" : ""})
                    </span>{" "}
                    ·{" "}
                    <span className="font-normal text-[#64748B]">
                      Applied {leave.appliedOn}
                    </span>
                  </p>

                  <p className="text-[15px] text-[#475569]">
                    Reason: &ldquo;{leave.reason}&rdquo;
                  </p>
                </div>

                {/* Clean Dedicated Footer Row: Salary Impact + Action Buttons */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
                  <div>
                    {leave.status === "Pending" && (
                      <span className="inline-flex items-center rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1.5 text-[14px] font-medium text-[#B45309] tabular-nums">
                        Salary Impact: If Approved with Cut: -
                        {formatINR(estCut)} ({leave.days} day
                        {leave.days > 1 ? "s" : ""} ×{" "}
                        {formatINR(dailyRate)}/day)
                      </span>
                    )}
                    {leave.status === "Approved (Paid)" && (
                      <span className="inline-flex items-center rounded-lg border border-[#BBF7D0] bg-[#ECFDF5] px-3 py-1.5 text-[14px] font-medium text-[#15803D]">
                        Paid Leave Approved · ₹0 deducted from salary
                      </span>
                    )}
                    {leave.status === "Approved (Cut Salary)" && (
                      <span className="inline-flex items-center rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-[14px] font-medium text-[#B91C1C] tabular-nums">
                        Salary Deducted: -{formatINR(estCut)} added to Dec
                        Salary Sheet
                      </span>
                    )}
                    {leave.status === "Rejected" && (
                      <span className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[14px] font-medium text-[#64748B]">
                        Request Rejected · No salary impact
                      </span>
                    )}
                  </div>

                  {leave.status === "Pending" ? (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          decideLeaveRequest(leave.id, "Approved (Paid)")
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#86EFAC] bg-[#ECFDF5] px-4 py-2 text-[14px] font-semibold text-[#15803D] hover:bg-[#DCFCE7] cursor-pointer whitespace-nowrap"
                      >
                        <Check className="h-4 w-4" />
                        Approve (Paid)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          decideLeaveRequest(leave.id, "Approved (Cut Salary)")
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#FCD34D] bg-[#FFFBEB] px-4 py-2 text-[14px] font-semibold text-[#B45309] hover:bg-[#FEF3C7] cursor-pointer whitespace-nowrap"
                      >
                        Approve (Cut Salary)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          decideLeaveRequest(leave.id, "Rejected")
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-[14px] font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer whitespace-nowrap"
                      >
                        <X className="h-4 w-4" />
                        Reject
                      </button>
                    </div>
                  ) : leave.decidedBy ? (
                    <div className="text-[13px] text-[#64748B]">
                      Reviewed by{" "}
                      <span className="font-medium text-[#334155]">
                        {leave.decidedBy}
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}

          {data.leaveRequests.length === 0 && (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center text-[15px] text-[#64748B]">
              No leave requests submitted yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
