"use client";

import React, { useMemo, useState } from "react";
import {
  Calculator,
  CalendarPlus,
  CheckCircle2,
  FileText,
  Send,
  UserCheck,
} from "lucide-react";
import { useSchool } from "@/context/SchoolContext";
import {
  calculateInclusiveDays,
  DEMO_MONTH_LABEL,
  DEMO_TODAY_LABEL,
  formatDateRange,
  formatINR,
  formatTime12h,
} from "@/lib/format";

export function TeacherMySalaryScreen() {
  const {
    data,
    currentTeacher,
    currentTeacherBreakdown,
    openMathModal,
    openPayslipModal,
  } = useSchool();

  const b = currentTeacherBreakdown;
  const myLeaves = data.leaveRequests.filter(
    (lr) => lr.staffId === currentTeacher.id
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-[#0F172A]">
          My Attendance &amp; Salary
        </h1>
        <p className="mt-0.5 text-[15px] text-[#64748B]">
          {currentTeacher.name} · {currentTeacher.role} · {DEMO_MONTH_LABEL}
        </p>
      </div>

      {/* Clear Read-Only Summary Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <p className="text-[14px] font-medium text-[#64748B]">
            Monthly Base Salary
          </p>
          <p className="mt-2 text-[28px] font-bold text-[#0F172A] tabular-nums">
            {formatINR(b.baseSalary)}
          </p>
          <p className="mt-2 text-[14px] text-[#64748B] tabular-nums">
            Per-day rate: {formatINR(b.dailyRate)}/day
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <p className="text-[14px] font-medium text-[#64748B]">
            Attendance Deduction
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <button
              type="button"
              onClick={() => openMathModal(currentTeacher.id)}
              className={`text-[28px] font-bold underline underline-offset-4 cursor-pointer tabular-nums ${
                b.totalDeduction > 0
                  ? "text-[#B91C1C] decoration-[#B91C1C]/40 hover:decoration-[#B91C1C]"
                  : "text-[#15803D] no-underline"
              }`}
            >
              {b.totalDeduction > 0 ? `-${formatINR(b.totalDeduction)}` : "₹0"}
            </button>
          </div>
          <button
            type="button"
            onClick={() => openMathModal(currentTeacher.id)}
            className="mt-2 inline-flex items-center gap-1.5 text-[14px] font-medium text-[#1B365D] hover:underline cursor-pointer"
          >
            <Calculator className="h-4 w-4" />
            See exact calculation
          </button>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <p className="text-[14px] font-medium text-[#64748B]">
            Net Payable ({DEMO_MONTH_LABEL})
          </p>
          <p className="mt-2 text-[28px] font-bold text-[#1B365D] tabular-nums">
            {formatINR(b.netPayable)}
          </p>
          <button
            type="button"
            onClick={() => openPayslipModal(currentTeacher.id)}
            className="mt-2 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#1B365D] hover:underline cursor-pointer"
          >
            <FileText className="h-4 w-4" />
            View My Payslip
          </button>
        </div>
      </div>

      {/* Read-Only Transparent Attendance & Deduction Explanation */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-6 py-4">
          <div>
            <h2 className="text-[17px] font-semibold text-[#0F172A]">
              My {DEMO_MONTH_LABEL} Attendance Record (Read-Only)
            </h2>
            <p className="text-[14px] text-[#64748B]">
              Recorded by school office · Today checked in at{" "}
              <span className="font-medium text-[#0F172A] tabular-nums">
                {formatTime12h(currentTeacher.todayCheckIn)}
              </span>
            </p>
          </div>
          <span className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[14px] font-semibold text-[#0F172A] tabular-nums">
            {b.totalPresent} Present · {b.totalLate} Late · {b.totalAbsent}{" "}
            Absent
          </span>
        </div>

        <div className="space-y-4 px-6 py-5">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-[13px] font-semibold uppercase tracking-wide text-[#64748B]">
              Transparent Salary Rule Applied
            </p>
            <p className="mt-1 text-[15px] font-semibold text-[#1B365D] tabular-nums">
              {b.formulaHeadline}
            </p>
            <p className="mt-1.5 text-[14px] text-[#475569]">
              Because every deduction is calculated directly from office check-in records and school rules, there are no surprises on salary day.
            </p>
          </div>

          {/* Late / Leave Dates */}
          <div>
            <h3 className="text-[14px] font-semibold text-[#334155]">
              Late Check-Ins Recorded This Month
            </h3>
            {currentTeacher.recentLateDates.length > 0 ? (
              <ul className="mt-2 divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0]">
                {currentTeacher.recentLateDates.map((entry, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between px-4 py-3 text-[14px]"
                  >
                    <span className="font-medium text-[#0F172A]">{entry}</span>
                    <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[12px] font-semibold text-[#B45309]">
                      Late Arrival
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[14px] text-[#15803D]">
                No late arrivals recorded this month.
              </p>
            )}
          </div>

          {myLeaves.length > 0 && (
            <div>
              <h3 className="text-[14px] font-semibold text-[#334155]">
                My {DEMO_MONTH_LABEL} Leave Requests
              </h3>
              <ul className="mt-2 divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0]">
                {myLeaves.map((lr) => (
                  <li
                    key={lr.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[14px]"
                  >
                    <div>
                      <span className="font-semibold text-[#0F172A]">
                        {formatDateRange(lr.startDate, lr.endDate)}
                      </span>{" "}
                      <span className="text-[#64748B]">
                        ({lr.days} day{lr.days > 1 ? "s" : ""}) — {lr.reason}
                      </span>
                    </div>
                    <span className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[12px] font-semibold text-[#334155]">
                      {lr.status}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function TeacherApplyLeaveScreen() {
  const { data, currentTeacher, submitTeacherLeaveRequest, setViewRole, setPrincipalPage, setSalaryTab } =
    useSchool();

  const [startDate, setStartDate] = useState("2026-12-28");
  const [endDate, setEndDate] = useState("2026-12-28");
  const [reason, setReason] = useState("");

  const calculatedDays = useMemo(
    () => calculateInclusiveDays(startDate, endDate),
    [startDate, endDate]
  );

  const myRequests = useMemo(
    () =>
      data.leaveRequests.filter((lr) => lr.staffId === currentTeacher.id),
    [data.leaveRequests, currentTeacher.id]
  );

  const estimatedCut = Math.round(
    (currentTeacher.monthlySalary / 30) * calculatedDays
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    submitTeacherLeaveRequest(startDate, endDate, reason);
    setReason("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-[#0F172A]">
          Apply for Leave
        </h1>
        <p className="mt-0.5 text-[15px] text-[#64748B]">
          Submit a leave request directly to {data.principalName}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Clean Application Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-3 rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5"
        >
          <div className="flex items-center gap-2.5 border-b border-[#E2E8F0] pb-3.5">
            <CalendarPlus className="h-5 w-5 text-[#1B365D]" />
            <h2 className="text-[17px] font-semibold text-[#0F172A]">
              New Leave Application
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="leave-start-date"
                className="block text-[14px] font-semibold text-[#334155]"
              >
                From Date
              </label>
              <input
                id="leave-start-date"
                type="date"
                required
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (e.target.value > endDate) {
                    setEndDate(e.target.value);
                  }
                }}
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[15px] text-[#0F172A] focus:border-[#1B365D] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="leave-end-date"
                className="block text-[14px] font-semibold text-[#334155]"
              >
                To Date
              </label>
              <input
                id="leave-end-date"
                type="date"
                required
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[15px] text-[#0F172A] focus:border-[#1B365D] focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[14px] flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-[#334155] tabular-nums">
              Duration: <strong>{calculatedDays} day{calculatedDays > 1 ? "s" : ""}</strong>
            </span>
            <span className="text-[#B45309] font-medium tabular-nums">
              If approved with cut: -{formatINR(estimatedCut)}
            </span>
          </div>

          <div>
            <label
              htmlFor="leave-reason-input"
              className="block text-[14px] font-semibold text-[#334155]"
            >
              Reason for Leave
            </label>
            <textarea
              id="leave-reason-input"
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Attending family function out of station"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[15px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1B365D] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[13px] text-[#64748B]">
              Goes directly to {data.principalName}&apos;s Leave Requests tab.
            </p>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#1B365D] px-5 py-2.5 text-[15px] font-semibold text-white hover:bg-[#152A4A] cursor-pointer"
            >
              <Send className="h-4 w-4" />
              Submit Leave Request
            </button>
          </div>
        </form>

        {/* Submitted Requests Status */}
        <div className="lg:col-span-2 rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
          <div>
            <h2 className="text-[17px] font-semibold text-[#0F172A]">
              My Recent Requests
            </h2>
            <p className="text-[14px] text-[#64748B]">
              Live approval status from Principal
            </p>
          </div>

          {myRequests.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center text-[14px] text-[#64748B]">
              You haven&apos;t submitted any leave requests yet this month.
            </div>
          ) : (
            <div className="space-y-3">
              {myRequests.map((lr) => (
                <div
                  key={lr.id}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-semibold text-[#0F172A]">
                      {formatDateRange(lr.startDate, lr.endDate)}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${
                        lr.status === "Pending"
                          ? "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                          : lr.status === "Approved (Paid)"
                          ? "border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]"
                          : lr.status === "Approved (Cut Salary)"
                          ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                          : "border-[#E2E8F0] bg-white text-[#64748B]"
                      }`}
                    >
                      {lr.status}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#475569]">
                    {lr.days} day{lr.days > 1 ? "s" : ""} · &ldquo;{lr.reason}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => {
                setViewRole("principal");
                setPrincipalPage("salary");
                setSalaryTab("leaves");
              }}
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#1B365D] hover:underline cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
              Switch to Principal View to review this request →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TeacherMyClassScreen() {
  const {
    data,
    currentTeacher,
    setStudentTodayStatus,
    markClassAllPresent,
    saveClassAttendanceAndNotify,
  } = useSchool();

  const [showSavedBanner, setShowSavedBanner] = useState(false);

  const class10A = useMemo(
    () => data.students.filter((s) => s.className === "Class 10-A"),
    [data.students]
  );

  const absentStudents = class10A.filter((s) => s.todayStatus === "Absent");
  const presentCount = class10A.length - absentStudents.length;

  const handleSave = () => {
    saveClassAttendanceAndNotify("Class 10-A");
    setShowSavedBanner(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#0F172A]">
            My Class Attendance — Class 10-A
          </h1>
          <p className="mt-0.5 text-[15px] text-[#64748B]">
            Class Teacher: {currentTeacher.name} · {DEMO_TODAY_LABEL}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="rounded-full border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-[14px] font-medium text-[#334155] tabular-nums">
            {presentCount} Present · {absentStudents.length} Absent
          </span>
          <button
            type="button"
            onClick={() => markClassAllPresent("Class 10-A")}
            className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-[14px] font-semibold text-[#1B365D] hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
          >
            <UserCheck className="h-4 w-4" />
            Mark All Present
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[13px] font-semibold uppercase tracking-wide text-[#475569]">
              <th className="px-5 py-3.5 whitespace-nowrap">Roll No.</th>
              <th className="px-4 py-3.5">Student Name</th>
              <th className="px-4 py-3.5">Parent &amp; Mobile</th>
              <th className="px-5 py-3.5 text-right whitespace-nowrap">
                Today&apos;s Attendance
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {class10A.map((stu) => (
              <tr
                key={stu.id}
                className="min-h-[60px] hover:bg-[#F8FAFC]/70"
              >
                <td className="px-5 py-3.5 text-[14px] font-medium text-[#64748B] tabular-nums whitespace-nowrap">
                  {stu.rollNo}
                </td>
                <td className="px-4 py-3.5 text-[15px] font-semibold text-[#0F172A]">
                  {stu.name}
                </td>
                <td className="px-4 py-3.5 text-[14px] text-[#475569]">
                  {stu.parentName}{" "}
                  <span className="text-[#64748B] tabular-nums">
                    · {stu.parentPhone}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-2">
                    {(["Present", "Absent"] as const).map((statusOpt) => {
                      const active = stu.todayStatus === statusOpt;
                      const activeClass =
                        statusOpt === "Present"
                          ? "border-[#86EFAC] bg-[#ECFDF5] text-[#15803D]"
                          : "border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]";
                      return (
                        <button
                          key={statusOpt}
                          type="button"
                          onClick={() => {
                            setStudentTodayStatus(stu.id, statusOpt);
                            setShowSavedBanner(false);
                          }}
                          aria-pressed={active}
                          className={`min-h-[38px] min-w-[92px] rounded-lg border px-4 py-1.5 text-[14px] font-medium transition-colors cursor-pointer ${
                            active
                              ? `${activeClass} font-semibold`
                              : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                          }`}
                        >
                          {statusOpt}
                        </button>
                      );
                    })}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-[14px] text-[#64748B]">
          {showSavedBanner
            ? absentStudents.length > 0
              ? `Saved! WhatsApp absent alerts logged for ${absentStudents.map((s) => s.name).join(", ")}.`
              : "Saved! All 12 students in Class 10-A are present."
            : "Attendance syncs live with the Principal's Students & Fees register."}
        </p>
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1B365D] px-6 py-3 text-[15px] font-semibold text-white hover:bg-[#152A4A] cursor-pointer whitespace-nowrap"
        >
          <Send className="h-4 w-4" />
          Save &amp; Notify Absent Parents
        </button>
      </div>
    </div>
  );
}
