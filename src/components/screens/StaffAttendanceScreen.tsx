"use client";

import React, { useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { useSchool } from "@/context/SchoolContext";
import { DEMO_TODAY_LABEL, formatINR, formatTime12h } from "@/lib/format";
import { deriveTodayStatus } from "@/lib/salary";
import { StaffStatus } from "@/types/school";

const STATUS_OPTIONS: StaffStatus[] = ["Present", "Late", "Half-Day", "Absent"];

function getStatusButtonClass(status: StaffStatus, active: boolean): string {
  if (!active) {
    return "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC] hover:border-[#CBD5E1]";
  }
  switch (status) {
    case "Present":
      return "border-[#86EFAC] bg-[#ECFDF5] text-[#15803D] font-semibold";
    case "Late":
      return "border-[#FCD34D] bg-[#FFFBEB] text-[#B45309] font-semibold";
    case "Half-Day":
      return "border-[#FCD34D] bg-[#FFFBEB] text-[#B45309] font-semibold";
    case "Absent":
      return "border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C] font-semibold";
  }
}

export function StaffAttendanceScreen() {
  const {
    data,
    salaryBreakdowns,
    setStaffTodayStatus,
    openMathModal,
    openSubstituteDrawer,
    setIsSalaryRulesOpen,
  } = useSchool();

  const [searchQuery, setSearchQuery] = useState("");

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return data.staff;
    return data.staff.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.role.toLowerCase().includes(q) ||
        s.subject.toLowerCase().includes(q)
    );
  }, [data.staff, searchQuery]);

  const lateCutoffLabel = formatTime12h(data.salaryRules.lateAfterTime);

  return (
    <div className="space-y-5">
      {/* Page Header + Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#0F172A]">
            Staff Attendance
          </h1>
          <p className="mt-0.5 text-[15px] text-[#64748B]">
            {DEMO_TODAY_LABEL} · Late after{" "}
            <span className="font-medium text-[#334155] tabular-nums">
              {lateCutoffLabel}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search teacher or subject..."
              aria-label="Search staff member"
              className="w-60 rounded-lg border border-[#CBD5E1] bg-white py-2.5 pl-10 pr-3.5 text-[15px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1B365D] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsSalaryRulesOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#1B365D]/30 bg-white px-4 py-2.5 text-[15px] font-semibold text-[#1B365D] transition-colors hover:bg-[#1B365D]/[0.05] cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Salary Cut Rules
          </button>
        </div>
      </div>

      {/* Spacious 5-Column Digital Attendance Register */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[13px] font-semibold uppercase tracking-wide text-[#475569]">
              <th className="px-5 py-3.5">Staff Member</th>
              <th className="px-3 py-3.5 whitespace-nowrap">Check-In</th>
              <th className="px-3 py-3.5 whitespace-nowrap">
                Today&apos;s Status
              </th>
              <th className="px-3 py-3.5 whitespace-nowrap">Month Record</th>
              <th className="px-5 py-3.5 text-right whitespace-nowrap">
                Month Deduction
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {filteredStaff.map((member) => {
              const status = deriveTodayStatus(member, data.salaryRules);
              const breakdown = salaryBreakdowns[member.id];
              const isAbsentToday = status === "Absent";
              const uncoveredCount = member.todayPeriods.filter(
                (p) => !p.assignedSubstituteId
              ).length;
              const totalPeriods = member.todayPeriods.length;
              const allCovered = totalPeriods > 0 && uncoveredCount === 0;

              return (
                <tr
                  key={member.id}
                  className="min-h-[64px] transition-colors hover:bg-[#F8FAFC]/70"
                >
                  {/* Col 1: Staff Member */}
                  <td className="px-5 py-3.5 align-middle">
                    <p className="text-[15px] font-semibold text-[#0F172A]">
                      {member.name}
                    </p>
                    <p className="text-[13px] text-[#64748B]">{member.role}</p>
                  </td>

                  {/* Col 2: Check-In */}
                  <td className="px-3 py-3.5 align-middle whitespace-nowrap">
                    {member.todayCheckIn ? (
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[14px] font-medium tabular-nums ${
                          status === "Late"
                            ? "bg-[#FFFBEB] text-[#B45309]"
                            : "text-[#334155]"
                        }`}
                      >
                        {formatTime12h(member.todayCheckIn)}
                      </span>
                    ) : (
                      <span className="text-[14px] text-[#94A3B8]">—</span>
                    )}
                  </td>

                  {/* Col 3: Today's Status (4 tactile pill buttons) */}
                  <td className="px-3 py-3.5 align-middle">
                    <div className="inline-flex items-center gap-1.5">
                      {STATUS_OPTIONS.map((opt) => {
                        const active = status === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setStaffTodayStatus(member.id, opt)}
                            aria-pressed={active}
                            className={`min-h-[36px] rounded-lg border px-2.5 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${getStatusButtonClass(
                              opt,
                              active
                            )}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </td>

                  {/* Col 4: Month Record */}
                  <td className="px-3 py-3.5 align-middle whitespace-nowrap">
                    <span className="inline-flex items-center rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[13px] font-medium text-[#334155] tabular-nums">
                      {breakdown.totalPresent}P · {breakdown.totalLate}L
                      {breakdown.totalHalfDay > 0
                        ? ` · ${breakdown.totalHalfDay}HD`
                        : ""}{" "}
                      · {breakdown.totalAbsent}A
                    </span>
                  </td>

                  {/* Col 5: Month Deduction + Uncovered Classes Assign Pill */}
                  <td className="px-5 py-3.5 align-middle text-right whitespace-nowrap">
                    <div className="flex flex-col items-end gap-1.5">
                      {breakdown.totalDeduction > 0 ? (
                        <button
                          type="button"
                          onClick={() => openMathModal(member.id)}
                          title="Click to view exact salary cut math"
                          className="inline-flex items-center rounded-md px-2 py-0.5 text-[15px] font-semibold text-[#B91C1C] underline decoration-[#B91C1C]/40 underline-offset-4 hover:bg-[#FEF2F2] hover:decoration-[#B91C1C] tabular-nums cursor-pointer"
                        >
                          {formatINR(breakdown.totalDeduction)}
                        </button>
                      ) : (
                        <span className="px-2 text-[15px] font-medium text-[#15803D] tabular-nums">
                          ₹0
                        </span>
                      )}

                      {isAbsentToday && totalPeriods > 0 && !allCovered && (
                        <button
                          type="button"
                          onClick={() => openSubstituteDrawer(member.id)}
                          className="inline-flex items-center rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[12px] font-semibold text-[#B45309] hover:bg-[#FEF3C7] cursor-pointer"
                        >
                          {uncoveredCount} class
                          {uncoveredCount > 1 ? "es" : ""} uncovered → Assign
                        </button>
                      )}

                      {isAbsentToday && totalPeriods > 0 && allCovered && (
                        <button
                          type="button"
                          onClick={() => openSubstituteDrawer(member.id)}
                          className="inline-flex items-center rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[12px] font-medium text-[#15803D] hover:bg-[#DCFCE7] cursor-pointer"
                        >
                          {totalPeriods} classes covered
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}

            {filteredStaff.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-10 text-center text-[15px] text-[#64748B]"
                >
                  No staff members match &ldquo;{searchQuery}&rdquo;.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
