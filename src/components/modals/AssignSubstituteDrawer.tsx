"use client";

import React, { useEffect } from "react";
import { CheckCircle2, Clock, UserCheck, X } from "lucide-react";
import { useSchool } from "@/context/SchoolContext";
import { getSuggestedSubstitutes } from "@/lib/salary";
import { formatINR } from "@/lib/format";

export function AssignSubstituteDrawer() {
  const {
    data,
    activeSubstituteStaffId,
    closeSubstituteDrawer,
    assignSubstitute,
    salaryBreakdowns,
  } = useSchool();

  useEffect(() => {
    if (!activeSubstituteStaffId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeSubstituteDrawer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeSubstituteStaffId, closeSubstituteDrawer]);

  if (!activeSubstituteStaffId) return null;
  const absentTeacher = data.staff.find(
    (s) => s.id === activeSubstituteStaffId
  );
  if (!absentTeacher) return null;

  const suggestions = getSuggestedSubstitutes(
    absentTeacher,
    data.staff,
    data.salaryRules,
    data.leaveRequests
  );

  const assignedCount = absentTeacher.todayPeriods.filter(
    (p) => p.assignedSubstituteId !== null
  ).length;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-slate-900/40"
      onClick={closeSubstituteDrawer}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[#E2E8F0] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sub-drawer-title"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#E2E8F0] px-6 py-5">
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-wide text-[#B45309]">
              Assign Substitute Teacher
            </p>
            <h2
              id="sub-drawer-title"
              className="mt-0.5 text-[19px] font-semibold text-[#0F172A]"
            >
              {absentTeacher.name}
            </h2>
            <p className="text-[14px] text-[#64748B]">
              {absentTeacher.role} · Absent Today
            </p>
          </div>
          <button
            type="button"
            onClick={closeSubstituteDrawer}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[14px]">
            <span className="font-medium text-[#334155]">
              Classes Scheduled Today
            </span>
            <span className="font-semibold text-[#1B365D] tabular-nums">
              {assignedCount} / {absentTeacher.todayPeriods.length} Covered
            </span>
          </div>

          {absentTeacher.todayPeriods.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center text-[15px] text-[#64748B]">
              No scheduled classroom periods for this staff member today.
            </div>
          ) : (
            <div className="space-y-5">
              {absentTeacher.todayPeriods.map((period) => {
                const assignedSub = period.assignedSubstituteId
                  ? data.staff.find((s) => s.id === period.assignedSubstituteId)
                  : null;

                // Exclude teachers already covering another period for this absent teacher
                const alreadyAssignedElsewhere = new Set(
                  absentTeacher.todayPeriods
                    .filter((p) => p.id !== period.id && p.assignedSubstituteId)
                    .map((p) => p.assignedSubstituteId as string)
                );

                // Filter suggestions who are free for this period (prefer not already covering another period)
                const freshFreeCandidates = suggestions
                  .filter(
                    (s) =>
                      !alreadyAssignedElsewhere.has(s.staff.id) &&
                      s.freeForPeriodIds.includes(period.id)
                  )
                  .slice(0, 3);
                const fallbackCandidates = suggestions
                  .filter((s) => !alreadyAssignedElsewhere.has(s.staff.id))
                  .slice(0, 3);
                const displayCandidates =
                  freshFreeCandidates.length > 0
                    ? freshFreeCandidates
                    : fallbackCandidates.length > 0
                    ? fallbackCandidates
                    : suggestions.slice(0, 3);

                return (
                  <div
                    key={period.id}
                    className="rounded-xl border border-[#E2E8F0] bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center rounded-md bg-[#1B365D]/10 px-2.5 py-0.5 text-[13px] font-semibold text-[#1B365D]">
                            {period.periodLabel}
                          </span>
                          <span className="text-[13px] text-[#64748B] inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {period.timeRange}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[16px] font-semibold text-[#0F172A]">
                          {period.className} · {period.subject}
                        </p>
                      </div>
                      {assignedSub && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-2.5 py-1 text-[12px] font-semibold text-[#15803D]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Covered
                        </span>
                      )}
                    </div>

                    {assignedSub ? (
                      <div className="mt-3 flex items-center justify-between rounded-lg border border-[#BBF7D0] bg-[#ECFDF5]/60 px-3.5 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <UserCheck className="h-4 w-4 text-[#15803D]" />
                          <div>
                            <p className="text-[14px] font-semibold text-[#0F172A]">
                              {assignedSub.name}
                            </p>
                            <p className="text-[12px] text-[#475569]">
                              {assignedSub.role}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            assignSubstitute(
                              absentTeacher.id,
                              period.id,
                              ""
                            )
                          }
                          className="hidden"
                        />
                        <span className="text-[13px] font-medium text-[#15803D]">
                          Assigned
                        </span>
                      </div>
                    ) : (
                      <div className="mt-3 space-y-2">
                        <p className="text-[13px] font-medium text-[#64748B]">
                          Free teachers available for this period:
                        </p>
                        {displayCandidates.map((cand) => (
                          <div
                            key={cand.staff.id}
                            className="flex items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-[14px] font-semibold text-[#0F172A]">
                                  {cand.staff.name}
                                </p>
                                {cand.sameDepartment && (
                                  <span className="rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-medium text-[#15803D]">
                                    Same Dept
                                  </span>
                                )}
                              </div>
                              <p className="text-[13px] text-[#64748B]">
                                {cand.staff.role} ·{" "}
                                {cand.currentMonthCuts === 0
                                  ? "Regular"
                                  : `Cuts: ${formatINR(cand.currentMonthCuts)}`}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                assignSubstitute(
                                  absentTeacher.id,
                                  period.id,
                                  cand.staff.id
                                )
                              }
                              className="shrink-0 rounded-lg bg-[#1B365D] px-3.5 py-1.5 text-[14px] font-medium text-white hover:bg-[#152A4A] cursor-pointer"
                            >
                              Assign
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Subtle Salary Note */}
          {salaryBreakdowns[absentTeacher.id] && (
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[13px] text-[#475569]">
              Substitute teachers are recorded in the daily period register automatically. No extra deduction is made from the substitute&apos;s salary.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[#E2E8F0] px-6 py-4 flex justify-end">
          <button
            type="button"
            onClick={closeSubstituteDrawer}
            className="rounded-lg border border-[#E2E8F0] bg-white px-5 py-2 text-[15px] font-medium text-[#334155] hover:bg-slate-50 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
