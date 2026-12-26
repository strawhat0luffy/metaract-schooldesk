"use client";

import React from "react";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  IndianRupee,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useSchool } from "@/context/SchoolContext";
import { formatDateRange, formatINR } from "@/lib/format";
import { deriveTodayStatus } from "@/lib/salary";

export function TodayScreen() {
  const {
    data,
    todayStaffSummary,
    salarySummary,
    salaryBreakdowns,
    pendingFeesSummary,
    setPrincipalPage,
    setSalaryTab,
    jumpToLeaveRequest,
    jumpToFeeRegister,
    openSubstituteDrawer,
    openMathModal,
    dismissDemoBanner,
  } = useSchool();

  // Absent teachers today who have classes
  const absentTeachersWithClasses = data.staff.filter(
    (s) =>
      deriveTodayStatus(s, data.salaryRules) === "Absent" &&
      s.todayPeriods.length > 0
  );

  const pendingLeaves = data.leaveRequests.filter(
    (lr) => lr.status === "Pending"
  );

  // Frequent latecomers / absent staff this month
  const frequentLatecomers = data.staff
    .map((member) => ({
      member,
      breakdown: salaryBreakdowns[member.id],
    }))
    .filter(
      (item) =>
        item.breakdown &&
        (item.breakdown.totalLate > 0 ||
          item.breakdown.totalAbsent > 0 ||
          item.breakdown.totalDeduction > 0)
    )
    .sort(
      (a, b) =>
        b.breakdown.totalDeduction - a.breakdown.totalDeduction ||
        b.breakdown.totalLate - a.breakdown.totalLate
    )
    .slice(0, 6);

  // Build combined "Needs Your Attention Today" list (max 5 items)
  const attentionCount =
    absentTeachersWithClasses.filter((t) =>
      t.todayPeriods.some((p) => !p.assignedSubstituteId)
    ).length + pendingLeaves.length;

  const presentSubtitleParts: string[] = [];
  if (todayStaffSummary.lateCount > 0)
    presentSubtitleParts.push(`${todayStaffSummary.lateCount} Late`);
  if (todayStaffSummary.halfDayCount > 0)
    presentSubtitleParts.push(`${todayStaffSummary.halfDayCount} Half-Day`);
  if (todayStaffSummary.absentCount > 0)
    presentSubtitleParts.push(`${todayStaffSummary.absentCount} Absent`);
  if (presentSubtitleParts.length === 0)
    presentSubtitleParts.push("All staff on time");

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-[#0F172A]">
          Today&apos;s Overview
        </h1>
        <p className="mt-0.5 text-[15px] text-[#64748B]">
          Saturday, 26 December 2026 · Everything updated live
        </p>
      </div>

      {/* Dismissible Quick Demo Guide Banner */}
      {!data.dismissedGuideBanner && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-[#CBD5E1] bg-white px-5 py-3.5">
          <p className="text-[15px] text-[#334155]">
            <span className="font-semibold text-[#1B365D]">
              Quick Demo Guide:
            </span>{" "}
            1. Mark a staff member Absent → 2. Assign a substitute → 3. Check
            their live Payslip
          </p>
          <button
            type="button"
            onClick={dismissDemoBanner}
            aria-label="Dismiss demo guide"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[13px] font-medium text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
          >
            Dismiss
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 3 Large, Clear Summary Cards (ONLY 3) */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {/* Card 1: Staff Present Today */}
        <button
          type="button"
          onClick={() => setPrincipalPage("attendance")}
          className="group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-6 text-left transition-colors hover:border-[#1B365D]/40 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-medium text-[#475569]">
              Staff Present Today
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#15803D]">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-[32px] font-bold leading-none text-[#0F172A] tabular-nums">
              {todayStaffSummary.presentOnTime} / {todayStaffSummary.totalStaff}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-[14px]">
            <span
              className={
                todayStaffSummary.absentCount > 0 ||
                todayStaffSummary.lateCount > 0
                  ? "font-medium text-[#B45309]"
                  : "font-medium text-[#15803D]"
              }
            >
              {presentSubtitleParts.join(", ")}
            </span>
            <ArrowRight className="h-4 w-4 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1B365D]" />
          </div>
        </button>

        {/* Card 2: Salary Cuts This Month */}
        <button
          type="button"
          onClick={() => {
            setSalaryTab("sheet");
            setPrincipalPage("salary");
          }}
          className="group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-6 text-left transition-colors hover:border-[#1B365D]/40 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-medium text-[#475569]">
              Salary Cuts This Month
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FFFBEB] text-[#B45309]">
              <IndianRupee className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-[32px] font-bold leading-none text-[#0F172A] tabular-nums">
              {formatINR(salarySummary.totalCuts)}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-[14px]">
            <span className="font-medium text-[#64748B] tabular-nums">
              across {salarySummary.staffWithCutsCount} staff
            </span>
            <ArrowRight className="h-4 w-4 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1B365D]" />
          </div>
        </button>

        {/* Card 3: Pending Fees */}
        <button
          type="button"
          onClick={jumpToFeeRegister}
          className="group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-6 text-left transition-colors hover:border-[#1B365D]/40 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-medium text-[#475569]">
              Pending Fees
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#B91C1C]">
              <AlertCircle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-[32px] font-bold leading-none text-[#0F172A] tabular-nums">
              {formatINR(pendingFeesSummary.overdueAmount)}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-[14px]">
            <span className="font-medium text-[#B91C1C] tabular-nums">
              overdue from {pendingFeesSummary.overdueCount} students
            </span>
            <ArrowRight className="h-4 w-4 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1B365D]" />
          </div>
        </button>
      </div>

      {/* Main 2-Column Clean Area */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left (Primary): Needs Your Attention Today */}
        <div className="lg:col-span-2 rounded-xl border border-[#E2E8F0] bg-white">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
            <div>
              <h2 className="text-[17px] font-semibold text-[#0F172A]">
                Needs Your Attention Today
              </h2>
              <p className="text-[14px] text-[#64748B]">
                Classes without a teacher and pending staff leave requests
              </p>
            </div>
            {attentionCount > 0 && (
              <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1 text-[13px] font-semibold text-[#B45309] tabular-nums">
                {attentionCount} pending
              </span>
            )}
          </div>

          <div className="divide-y divide-[#E2E8F0]">
            {/* Absent Teachers Needing Substitutes */}
            {absentTeachersWithClasses.map((teacher) => {
              const uncoveredCount = teacher.todayPeriods.filter(
                (p) => !p.assignedSubstituteId
              ).length;
              const allCovered = uncoveredCount === 0;

              return (
                <div
                  key={teacher.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[16px] font-semibold text-[#0F172A]">
                        {teacher.name}
                      </span>
                      <span className="text-[14px] text-[#64748B]">
                        ({teacher.subject})
                      </span>
                      {allCovered ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[12px] font-semibold text-[#15803D]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          All classes covered
                        </span>
                      ) : (
                        <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-[12px] font-semibold text-[#B91C1C] tabular-nums">
                          Absent · {uncoveredCount} class
                          {uncoveredCount > 1 ? "es" : ""} uncovered
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[14px] text-[#475569]">
                      {teacher.todayPeriods
                        .map((p) => `${p.periodLabel}: ${p.className} ${p.subject}`)
                        .join(" · ")}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openSubstituteDrawer(teacher.id)}
                    className={`shrink-0 rounded-lg px-4 py-2 text-[14px] font-medium transition-colors cursor-pointer ${
                      allCovered
                        ? "border border-[#E2E8F0] bg-white text-[#334155] hover:bg-slate-50"
                        : "bg-[#1B365D] text-white hover:bg-[#152A4A]"
                    }`}
                  >
                    {allCovered ? "View Substitute" : "Assign Substitute"}
                  </button>
                </div>
              );
            })}

            {/* Pending Leave Requests */}
            {pendingLeaves.slice(0, 3).map((leave) => {
              const staffMember = data.staff.find(
                (s) => s.id === leave.staffId
              );
              const estCut = staffMember
                ? Math.round((staffMember.monthlySalary / 30) * leave.days)
                : 0;

              return (
                <div
                  key={leave.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[16px] font-semibold text-[#0F172A]">
                        {leave.staffName}
                      </span>
                      <span className="text-[14px] text-[#64748B]">
                        ({leave.staffRole})
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[12px] font-semibold text-[#B45309]">
                        <CalendarClock className="h-3.5 w-3.5" />
                        Leave Request
                      </span>
                    </div>
                    <p className="mt-1 text-[14px] text-[#475569]">
                      {formatDateRange(leave.startDate, leave.endDate)} (
                      {leave.days} day{leave.days > 1 ? "s" : ""}) · &ldquo;
                      {leave.reason}&rdquo;
                    </p>
                    <p className="mt-1 text-[13px] font-medium text-[#64748B] tabular-nums">
                      If approved with salary cut: -{formatINR(estCut)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => jumpToLeaveRequest(leave.id)}
                    className="shrink-0 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-[14px] font-medium text-[#1B365D] hover:bg-[#F8FAFC] cursor-pointer"
                  >
                    Review
                  </button>
                </div>
              );
            })}

            {absentTeachersWithClasses.length === 0 &&
              pendingLeaves.length === 0 && (
                <div className="px-6 py-10 text-center">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-[#15803D]" />
                  <p className="mt-2 text-[16px] font-semibold text-[#0F172A]">
                    Everything is clear for today
                  </p>
                  <p className="mt-1 text-[14px] text-[#64748B]">
                    All absent classes have substitutes and all leave requests have been reviewed.
                  </p>
                </div>
              )}
          </div>
        </div>

        {/* Right (Secondary): Frequent Latecomers This Month */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white">
          <div className="border-b border-[#E2E8F0] px-6 py-4">
            <h2 className="text-[17px] font-semibold text-[#0F172A]">
              Frequent Latecomers This Month
            </h2>
            <p className="text-[14px] text-[#64748B]">
              Click any cut amount to verify exact math
            </p>
          </div>

          {frequentLatecomers.length === 0 ? (
            <div className="px-6 py-10 text-center text-[14px] text-[#64748B]">
              No late arrivals or absences recorded this month.
            </div>
          ) : (
            <div className="px-5 py-3">
              <table className="w-full border-collapse text-left text-[14px]">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[12px] font-semibold uppercase tracking-wide text-[#64748B]">
                    <th className="py-2.5 pr-2">Teacher</th>
                    <th className="py-2.5 px-2">Late / Abs</th>
                    <th className="py-2.5 pl-2 text-right">Total Cut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {frequentLatecomers.map(({ member, breakdown }) => (
                    <tr key={member.id} className="h-[56px]">
                      <td className="py-2.5 pr-2">
                        <p className="font-medium text-[#0F172A]">
                          {member.name}
                        </p>
                        <p className="text-[12px] text-[#64748B]">
                          {member.subject}
                        </p>
                      </td>
                      <td className="py-2.5 px-2 text-[13px] text-[#475569] tabular-nums whitespace-nowrap">
                        {breakdown.totalLate}L · {breakdown.totalAbsent}A
                      </td>
                      <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                        {breakdown.totalDeduction > 0 ? (
                          <button
                            type="button"
                            onClick={() => openMathModal(member.id)}
                            className="font-semibold text-[#B91C1C] underline decoration-[#B91C1C]/40 underline-offset-4 hover:decoration-[#B91C1C] tabular-nums cursor-pointer"
                          >
                            {formatINR(breakdown.totalDeduction)}
                          </button>
                        ) : (
                          <span className="text-[#15803D] font-medium tabular-nums">
                            ₹0
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-t border-[#E2E8F0] px-6 py-3.5">
            <button
              type="button"
              onClick={() => setPrincipalPage("attendance")}
              className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#1B365D] hover:underline cursor-pointer"
            >
              <UserCheck className="h-4 w-4" />
              Open Full Staff Attendance Register
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
