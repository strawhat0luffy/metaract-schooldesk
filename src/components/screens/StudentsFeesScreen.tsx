"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Bell,
  CalendarClock,
  Check,
  Info,
  Loader2,
  MessageCircle,
  MessageSquare,
  Printer,
  RefreshCw,
  Send,
  ShieldCheck,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useSchool } from "@/context/SchoolContext";
import { CLASS_LIST } from "@/data/seedData";
import {
  DEMO_MONTH_LABEL,
  DEMO_TODAY_LABEL,
  formatINR,
  numberToIndianWords,
} from "@/lib/format";
import {
  ReminderApiError,
  sendFeeReminders,
  toReminderStudentPayload,
  type FeeReminderSendResult,
} from "@/lib/reminders";
import {
  DEFAULT_AUTO_REMINDER_SCHEDULE,
  MONTH_DAY_OPTIONS,
  WEEKDAY_OPTIONS,
  clearAutoReminderSchedule,
  describeAutoReminderSchedule,
  loadAutoReminderSchedule,
  saveAutoReminderSchedule,
  type AutoReminderSchedule,
} from "@/lib/reminderSchedule";
import { buildFeeReminderMessage } from "@/lib/whatsapp";
import {
  ClassName,
  PaymentMode,
  Student,
  StudentAttendanceStatus,
} from "@/types/school";

function getFeeStatus(student: Student): "Paid" | "Partial" | "Overdue" {
  const balance = Math.max(0, student.totalFee - student.paidFee);
  if (balance === 0) return "Paid";
  if (student.paidFee === 0) return "Overdue";
  return "Partial";
}

/** Renders the *bold* markers used in WhatsApp messages as real bold text. */
function renderWhatsAppPreview(text: string): React.ReactNode[] {
  return text.split(/(\*[^*\n]+\*)/g).map((part, index) => {
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
      return (
        <strong key={index} className="font-semibold">
          {part.slice(1, -1)}
        </strong>
      );
    }
    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

type ReminderMode = "single" | "bulk";
type ReminderPhase = "compose" | "sending" | "partial";

interface ReminderDialogState {
  mode: ReminderMode;
  /** Every student included when the dialog was opened. */
  students: Student[];
}

export function StudentsFeesScreen() {
  const {
    data,
    studentsTab,
    setStudentsTab,
    feeFilter,
    setFeeFilter,
    pendingFeesSummary,
    setStudentTodayStatus,
    markClassAllPresent,
    saveClassAttendanceAndNotify,
    collectStudentFee,
    sendFeeReminder,
    sendBulkFeeReminders,
    closeReceiptModal,
  } = useSchool();

  const [selectedClass, setSelectedClass] = useState<ClassName>("Class 10-A");

  // Local modals
  const [whatsappAbsentModalOpen, setWhatsappAbsentModalOpen] = useState(false);
  const [collectFeeStudent, setCollectFeeStudent] = useState<Student | null>(
    null
  );
  const [feeAmountInput, setFeeAmountInput] = useState<string>("");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("UPI");
  const [paymentRef, setPaymentRef] = useState<string>("");

  // Server-sent fee reminder dialog
  const [reminderRequest, setReminderRequest] =
    useState<ReminderDialogState | null>(null);
  const [reminderPhase, setReminderPhase] =
    useState<ReminderPhase>("compose");
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [reminderResult, setReminderResult] =
    useState<FeeReminderSendResult | null>(null);
  const [reminderRetryStudents, setReminderRetryStudents] = useState<Student[]>(
    []
  );
  const [sendingSeconds, setSendingSeconds] = useState(0);

  // Preview-only automatic reminder plan (saved locally, never scheduled)
  const [autoSchedule, setAutoSchedule] =
    useState<AutoReminderSchedule | null>(null);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [scheduleDraft, setScheduleDraft] = useState<AutoReminderSchedule>(
    DEFAULT_AUTO_REMINDER_SCHEDULE
  );

  const reminderPreviewStudent =
    reminderRetryStudents[0] ?? reminderRequest?.students[0] ?? null;
  const reminderMessage = useMemo(
    () =>
      reminderPreviewStudent
        ? buildFeeReminderMessage({
            schoolName: data.schoolName,
            student: reminderPreviewStudent,
            monthLabel: DEMO_MONTH_LABEL,
          })
        : "",
    [data.schoolName, reminderPreviewStudent]
  );

  const classStudents = useMemo(
    () => data.students.filter((s) => s.className === selectedClass),
    [data.students, selectedClass]
  );

  const classAbsentStudents = useMemo(
    () => classStudents.filter((s) => s.todayStatus === "Absent"),
    [classStudents]
  );

  const classPresentCount = classStudents.length - classAbsentStudents.length;

  const filteredFeeStudents = useMemo(() => {
    return data.students.filter((s) => {
      const st = getFeeStatus(s);
      if (feeFilter === "All") return true;
      return st === feeFilter;
    });
  }, [data.students, feeFilter]);

  const pendingStudents = useMemo(
    () => data.students.filter((s) => s.totalFee - s.paidFee > 0),
    [data.students]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAutoSchedule(loadAutoReminderSchedule());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (reminderPhase !== "sending") return;
    const timer = window.setInterval(() => {
      setSendingSeconds((seconds) => seconds + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [reminderPhase]);

  // Close local modals on Escape (never interrupt a send in progress)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setWhatsappAbsentModalOpen(false);
      setCollectFeeStudent(null);
      setIsScheduleModalOpen(false);
      if (reminderPhase !== "sending") {
        setReminderRequest(null);
        setReminderPhase("compose");
        setReminderError(null);
        setReminderResult(null);
        setReminderRetryStudents([]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [reminderPhase]);

  const handleSaveAttendance = () => {
    saveClassAttendanceAndNotify(selectedClass);
    setWhatsappAbsentModalOpen(true);
  };

  const openCollectModal = (student: Student) => {
    const balance = Math.max(0, student.totalFee - student.paidFee);
    setCollectFeeStudent(student);
    setFeeAmountInput(String(balance));
    setPaymentMode("UPI");
    setPaymentRef("");
  };

  const handleConfirmCollectFee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectFeeStudent) return;
    const amount = Number(feeAmountInput);
    if (Number.isNaN(amount) || amount <= 0) return;
    const receipt = collectStudentFee(
      collectFeeStudent.id,
      amount,
      paymentMode,
      paymentRef
    );
    setCollectFeeStudent(null);
    if (receipt) {
      // Receipt modal is automatically opened via SchoolContext activeReceipt
    }
  };

  const resetReminderState = () => {
    setReminderRequest(null);
    setReminderPhase("compose");
    setReminderError(null);
    setReminderResult(null);
    setReminderRetryStudents([]);
    setSendingSeconds(0);
  };

  const openReminderModal = (student: Student) => {
    resetReminderState();
    setReminderRequest({ mode: "single", students: [student] });
  };

  const openBulkReminderModal = () => {
    if (pendingStudents.length === 0) return;
    resetReminderState();
    setReminderRequest({ mode: "bulk", students: pendingStudents });
  };

  const closeReminderModal = () => {
    if (reminderPhase === "sending") return;
    resetReminderState();
  };

  const submitReminders = async (targets: Student[]) => {
    if (!reminderRequest || targets.length === 0) return;

    setReminderError(null);
    setReminderResult(null);
    setSendingSeconds(0);
    setReminderPhase("sending");

    try {
      const result = await sendFeeReminders({
        schoolName: data.schoolName,
        monthLabel: DEMO_MONTH_LABEL,
        students: targets.map(toReminderStudentPayload),
      });

      const hasResults =
        Array.isArray(result.results) && result.results.length > 0;
      const failedIds = new Set(
        hasResults
          ? result.results!.filter((entry) => !entry.ok).map((entry) => entry.studentId)
          : []
      );
      const failedStudents = hasResults
        ? targets.filter((student) => failedIds.has(student.id))
        : [];
      const sentStudents = hasResults
        ? targets.filter((student) => !failedIds.has(student.id))
        : result.ok
          ? targets
          : [];
      const sentIds = sentStudents.map((student) => student.id);

      if (sentIds.length > 0) {
        if (reminderRequest.mode === "single" && sentIds.length === 1) {
          sendFeeReminder(sentIds[0]);
        } else {
          sendBulkFeeReminders(
            sentIds,
            failedStudents.map((student) => student.id)
          );
        }
      }

      if (result.ok) {
        resetReminderState();
        return;
      }

      if (sentIds.length > 0 && failedStudents.length > 0) {
        setReminderRetryStudents(failedStudents);
        setReminderResult(result);
        setReminderPhase("partial");
        return;
      }

      setReminderError(
        result.error ??
          "The reminder could not be sent. Please check the connection and try again."
      );
      setReminderPhase("compose");
    } catch (error) {
      setReminderError(
        error instanceof ReminderApiError
          ? error.message
          : "Something went wrong while sending the reminder. Please try again."
      );
      setReminderPhase("compose");
    }
  };

  const handleConfirmSendReminder = () => {
    if (!reminderRequest || reminderPhase === "sending") return;
    const targets =
      reminderRetryStudents.length > 0
        ? reminderRetryStudents
        : reminderRequest.students;
    void submitReminders(targets);
  };

  const openScheduleModal = () => {
    setScheduleDraft(autoSchedule ?? DEFAULT_AUTO_REMINDER_SCHEDULE);
    setIsScheduleModalOpen(true);
  };

  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    setAutoSchedule(saveAutoReminderSchedule(scheduleDraft));
    setIsScheduleModalOpen(false);
  };

  const handleClearSchedule = () => {
    clearAutoReminderSchedule();
    setAutoSchedule(null);
    setIsScheduleModalOpen(false);
  };

  const isBulkReminder = reminderRequest?.mode === "bulk";
  const reminderTotal = reminderRequest?.students.length ?? 0;
  const reminderDisplayStudents =
    reminderRetryStudents.length > 0
      ? reminderRetryStudents
      : (reminderRequest?.students ?? []);
  const reminderTargetsCount = reminderDisplayStudents.length;
  const reminderDisplayTotal = reminderDisplayStudents.reduce(
    (sum, s) => sum + Math.max(0, s.totalFee - s.paidFee),
    0
  );
  const isRetryingReminder = isBulkReminder && reminderRetryStudents.length > 0;

  return (
    <div className="space-y-6">
      {/* Header + 2 Clean Tabs */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#0F172A]">
            Students &amp; Fees
          </h1>
          <p className="mt-0.5 text-[15px] text-[#64748B]">
            Daily class attendance with parent WhatsApp alerts and quarterly fee register
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-white p-1">
          <button
            type="button"
            onClick={() => setStudentsTab("attendance")}
            className={`rounded-lg px-4 py-2 text-[15px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              studentsTab === "attendance"
                ? "bg-[#1B365D] text-white"
                : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            Class Attendance
          </button>
          <button
            type="button"
            onClick={() => setStudentsTab("fees")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-[15px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              studentsTab === "fees"
                ? "bg-[#1B365D] text-white"
                : "text-[#475569] hover:text-[#0F172A]"
            }`}
          >
            Fee Register
            {pendingFeesSummary.overdueCount > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-[12px] font-semibold tabular-nums ${
                  studentsTab === "fees"
                    ? "bg-white text-[#1B365D]"
                    : "bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]"
                }`}
              >
                {pendingFeesSummary.overdueCount} overdue
              </span>
            )}
          </button>
        </div>
      </div>

      {/* TAB 1: Class Attendance */}
      {studentsTab === "attendance" && (
        <div className="space-y-5">
          {/* Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white px-5 py-4">
            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="class-select"
                className="text-[15px] font-medium text-[#334155]"
              >
                Select Class:
              </label>
              <select
                id="class-select"
                value={selectedClass}
                onChange={(e) =>
                  setSelectedClass(e.target.value as ClassName)
                }
                className="rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-[15px] font-semibold text-[#0F172A] focus:border-[#1B365D] focus:outline-none cursor-pointer"
              >
                {CLASS_LIST.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls} (12 students)
                  </option>
                ))}
              </select>

              <span className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-[14px] font-medium text-[#334155] tabular-nums">
                {classPresentCount} Present · {classAbsentStudents.length} Absent
              </span>
            </div>

            <button
              type="button"
              onClick={() => markClassAllPresent(selectedClass)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-[14px] font-semibold text-[#1B365D] hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
            >
              <UserCheck className="h-4 w-4" />
              Mark All Present
            </button>
          </div>

          {/* Spacious Student List (4 Columns) */}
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
                {classStudents.map((student) => {
                  return (
                    <tr
                      key={student.id}
                      className="min-h-[60px] hover:bg-[#F8FAFC]/70"
                    >
                      <td className="px-5 py-3.5 text-[14px] font-medium text-[#64748B] tabular-nums whitespace-nowrap">
                        {student.rollNo}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-[15px] font-semibold text-[#0F172A]">
                          {student.name}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-[14px] text-[#475569]">
                        {student.parentName}{" "}
                        <span className="text-[#64748B] tabular-nums">
                          · {student.parentPhone}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {(["Present", "Absent"] as StudentAttendanceStatus[]).map(
                            (statusOpt) => {
                              const active = student.todayStatus === statusOpt;
                              let activeStyle = "";
                              if (statusOpt === "Present") {
                                activeStyle =
                                  "border-[#86EFAC] bg-[#ECFDF5] text-[#15803D]";
                              } else {
                                activeStyle =
                                  "border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]";
                              }
                              return (
                                <button
                                  key={statusOpt}
                                  type="button"
                                  onClick={() =>
                                    setStudentTodayStatus(student.id, statusOpt)
                                  }
                                  aria-pressed={active}
                                  className={`min-h-[38px] min-w-[92px] rounded-lg border px-4 py-1.5 text-[14px] font-medium transition-colors cursor-pointer ${
                                    active
                                      ? `${activeStyle} font-semibold`
                                      : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                                  }`}
                                >
                                  {statusOpt}
                                </button>
                              );
                            }
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Primary CTA Bottom-Right */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <p className="text-[14px] text-[#64748B]">
              {classAbsentStudents.length > 0
                ? `${classAbsentStudents.length} absent student${
                    classAbsentStudents.length > 1 ? "s" : ""
                  }: ${classAbsentStudents.map((s) => s.name).join(", ")}`
                : `All ${classPresentCount} students in ${selectedClass} are present today.`}
            </p>
            <button
              type="button"
              onClick={handleSaveAttendance}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1B365D] px-6 py-3 text-[15px] font-semibold text-white hover:bg-[#152A4A] cursor-pointer whitespace-nowrap"
            >
              <Send className="h-4 w-4" />
              {classAbsentStudents.length > 0
                ? `Save & Notify Absent Parents (${classAbsentStudents.length})`
                : "Save & Notify Absent Parents"}
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: Fee Register */}
      {studentsTab === "fees" && (
        <div className="space-y-5">
          {/* Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { key: "All", label: "All", count: data.students.length },
                  {
                    key: "Overdue",
                    label: "Overdue",
                    count: pendingFeesSummary.overdueCount,
                  },
                  {
                    key: "Partial",
                    label: "Partial",
                    count: pendingFeesSummary.partialCount,
                  },
                  {
                    key: "Paid",
                    label: "Paid",
                    count: pendingFeesSummary.paidCount,
                  },
                ] as const
              ).map((pill) => {
                const active = feeFilter === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setFeeFilter(pill.key)}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[14px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? "border-[#1B365D] bg-[#1B365D] text-white"
                        : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <span>{pill.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[12px] font-semibold tabular-nums ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-[#F1F5F9] text-[#334155]"
                      }`}
                    >
                      {pill.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <p className="text-[14px] font-medium text-[#475569] tabular-nums">
                Total Unpaid:{" "}
                <span className="font-bold text-[#B91C1C]">
                  {formatINR(pendingFeesSummary.totalPending)}
                </span>{" "}
                ({formatINR(pendingFeesSummary.overdueAmount)} overdue)
              </p>
              {pendingStudents.length > 0 && (
                <button
                  id="send-all-reminders"
                  type="button"
                  onClick={openBulkReminderModal}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-[14px] font-semibold text-white hover:bg-[#166534] cursor-pointer whitespace-nowrap"
                >
                  <Send className="h-4 w-4" />
                  Send to All ({pendingStudents.length})
                </button>
              )}
            </div>
          </div>

          {/* Clean 5-Column Fee Register Table */}
          <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[13px] font-semibold uppercase tracking-wide text-[#475569]">
                  <th className="px-5 py-3.5">Student &amp; Class</th>
                  <th className="px-3 py-3.5 text-right whitespace-nowrap">
                    Total Fee
                  </th>
                  <th className="px-3 py-3.5 text-right whitespace-nowrap">
                    Paid
                  </th>
                  <th className="px-3 py-3.5 text-right whitespace-nowrap">
                    Balance Due
                  </th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredFeeStudents.map((student) => {
                  const balance = Math.max(0, student.totalFee - student.paidFee);
                  const status = getFeeStatus(student);
                  return (
                    <tr
                      key={student.id}
                      className="min-h-[60px] hover:bg-[#F8FAFC]/70"
                    >
                      <td className="px-5 py-3.5">
                        <p className="text-[15px] font-semibold text-[#0F172A]">
                          {student.name}
                        </p>
                        <p className="text-[13px] text-[#64748B]">
                          {student.className} · Roll {student.rollNo} ·{" "}
                          {student.parentName}
                        </p>
                      </td>

                      <td className="px-3 py-3.5 text-right text-[15px] text-[#334155] tabular-nums whitespace-nowrap">
                        {formatINR(student.totalFee)}
                      </td>

                      <td className="px-3 py-3.5 text-right text-[15px] text-[#15803D] font-medium tabular-nums whitespace-nowrap">
                        {formatINR(student.paidFee)}
                      </td>

                      <td className="px-3 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex flex-col items-end gap-1">
                          <span
                            className={`text-[15px] font-bold tabular-nums ${
                              balance > 0 ? "text-[#0F172A]" : "text-[#15803D]"
                            }`}
                          >
                            {formatINR(balance)}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                              status === "Overdue"
                                ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                                : status === "Partial"
                                ? "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                                : "border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]"
                            }`}
                          >
                            {status}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {balance > 0 ? (
                            <>
                              <button
                                type="button"
                                onClick={() => openCollectModal(student)}
                                className="rounded-lg bg-[#1B365D] px-3.5 py-1.5 text-[13px] font-semibold text-white hover:bg-[#152A4A] cursor-pointer whitespace-nowrap"
                              >
                                Collect Fee
                              </button>
                              <button
                                type="button"
                                onClick={() => openReminderModal(student)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-[13px] font-medium text-[#334155] hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
                              >
                                <Bell className="h-3.5 w-3.5" />
                                Send Reminder
                              </button>
                            </>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-1 text-[13px] font-medium text-[#15803D]">
                              <Check className="h-4 w-4" />
                              Cleared
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredFeeStudents.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-10 text-center text-[15px] text-[#64748B]"
                    >
                      No students in the &ldquo;{feeFilter}&rdquo; category.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Preview-only automatic reminder plan */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#1B365D]">
                  <CalendarClock className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[15px] font-semibold text-[#0F172A]">
                      Automatic Fee Reminders
                    </h3>
                    <span className="rounded-full border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-semibold text-[#475569]">
                      Preview only
                    </span>
                  </div>
                  <p
                    id="auto-reminder-plan-summary"
                    className="mt-1 text-[14px] text-[#334155]"
                  >
                    {autoSchedule
                      ? `${describeAutoReminderSchedule(autoSchedule)} · ${pendingStudents.length} parent${
                          pendingStudents.length === 1 ? "" : "s"
                        } with pending fees`
                      : "No recurring plan saved yet. Configure a schedule to show how automatic reminders would work."}
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[#64748B]">
                    This is a demo preview. Nothing runs in the background or
                    sends automatically — reminders go out only when you press
                    Send Reminder or Send to All.
                  </p>
                </div>
              </div>
              <button
                id="auto-reminder-configure"
                type="button"
                onClick={openScheduleModal}
                className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-[14px] font-semibold text-[#1B365D] hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
              >
                <CalendarClock className="h-4 w-4" />
                {autoSchedule ? "Edit Schedule" : "Configure Schedule"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: WhatsApp Absent Parents Preview */}
      {whatsappAbsentModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          onClick={() => setWhatsappAbsentModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl border border-[#E2E8F0] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#15803D]">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-[17px] font-semibold text-[#0F172A]">
                    WhatsApp Parent Alert Preview
                  </h2>
                  <p className="text-[13px] text-[#64748B]">
                    {selectedClass} · {DEMO_TODAY_LABEL}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWhatsappAbsentModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 px-6 py-5 max-h-[65vh] overflow-y-auto">
              {classAbsentStudents.length === 0 ? (
                <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] p-5 text-center">
                  <p className="text-[16px] font-semibold text-[#15803D]">
                    All 12 students in {selectedClass} are Present today.
                  </p>
                  <p className="mt-1 text-[14px] text-[#334155]">
                    No parent absence alerts needed to be sent.
                  </p>
                </div>
              ) : (
                classAbsentStudents.map((stu) => (
                  <div
                    key={stu.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                  >
                    <div className="flex items-center justify-between text-[13px] text-[#64748B] pb-2 border-b border-[#E2E8F0]">
                      <span className="font-semibold text-[#0F172A]">
                        To: {stu.parentName} ({stu.name})
                      </span>
                      <span className="tabular-nums">{stu.parentPhone}</span>
                    </div>
                    <div className="mt-3 rounded-lg border border-[#BBF7D0] bg-[#ECFDF5]/70 p-3.5 text-[14px] leading-relaxed text-[#0F172A]">
                      <p>
                        Namaste {stu.parentName},
                        <br />
                        <br />
                        This is to inform you that{" "}
                        <span className="font-semibold">{stu.name}</span> (
                        {stu.className}, Roll No. {stu.rollNo}) was marked{" "}
                        <span className="font-semibold text-[#B91C1C]">
                          Absent
                        </span>{" "}
                        in school today ({DEMO_TODAY_LABEL}).
                        <br />
                        <br />
                        Please reply to this message with the reason for leave or call the school office.
                        <br />
                        <span className="text-[13px] text-[#475569]">
                          — {data.schoolName}
                        </span>
                      </p>
                    </div>
                  </div>
                ))
              )}

              <p className="text-[13px] text-[#64748B]">
                Attendance has been saved to the school register and recorded in Change History.
              </p>
            </div>

            <div className="flex justify-end border-t border-[#E2E8F0] px-6 py-3.5">
              <button
                type="button"
                onClick={() => setWhatsappAbsentModalOpen(false)}
                className="rounded-lg bg-[#1B365D] px-5 py-2 text-[15px] font-medium text-white hover:bg-[#152A4A] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Collect Fee Modal */}
      {collectFeeStudent && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          onClick={() => setCollectFeeStudent(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
              <div>
                <h2 className="text-[18px] font-semibold text-[#0F172A]">
                  Collect School Fee
                </h2>
                <p className="text-[14px] text-[#64748B]">
                  {collectFeeStudent.name} · {collectFeeStudent.className}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCollectFeeStudent(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleConfirmCollectFee}
              className="space-y-5 px-6 py-5"
            >
              <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[14px]">
                <span className="text-[#64748B]">Remaining Balance Due</span>
                <span className="text-[17px] font-bold text-[#0F172A] tabular-nums">
                  {formatINR(
                    collectFeeStudent.totalFee - collectFeeStudent.paidFee
                  )}
                </span>
              </div>

              <div>
                <label
                  htmlFor="collect-amount-input"
                  className="block text-[14px] font-semibold text-[#334155]"
                >
                  Amount Received (₹)
                </label>
                <input
                  id="collect-amount-input"
                  type="number"
                  min={1}
                  max={
                    collectFeeStudent.totalFee - collectFeeStudent.paidFee
                  }
                  required
                  value={feeAmountInput}
                  onChange={(e) => setFeeAmountInput(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-[17px] font-semibold text-[#0F172A] tabular-nums focus:border-[#1B365D] focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-[14px] font-semibold text-[#334155]">
                  Payment Mode
                </span>
                <div className="mt-2 grid grid-cols-3 gap-2.5">
                  {(["Cash", "UPI", "Cheque"] as PaymentMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPaymentMode(mode)}
                      className={`rounded-lg border py-2.5 text-[15px] font-semibold transition-colors cursor-pointer ${
                        paymentMode === mode
                          ? "border-[#1B365D] bg-[#1B365D] text-white"
                          : "border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="payment-ref-input"
                  className="block text-[14px] font-medium text-[#334155]"
                >
                  Receipt Note / UPI Ref{" "}
                  <span className="font-normal text-[#64748B]">(Optional)</span>
                </label>
                <input
                  id="payment-ref-input"
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="e.g. UPI Ref 431209812 or Cheque #204"
                  className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[15px] text-[#0F172A] focus:border-[#1B365D] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCollectFeeStudent(null)}
                  className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-[15px] font-medium text-[#334155] hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1B365D] px-5 py-2 text-[15px] font-semibold text-white hover:bg-[#152A4A] cursor-pointer"
                >
                  Record &amp; Generate Receipt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Server-sent WhatsApp Fee Reminder */}
      {reminderRequest && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          onClick={closeReminderModal}
        >
          <div
            id="fee-reminder-dialog"
            className="flex max-h-[calc(100vh-2rem)] w-full max-w-xl flex-col rounded-xl border border-[#E2E8F0] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="fee-reminder-title"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-6 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#15803D]">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="fee-reminder-title"
                    className="text-[17px] font-bold text-[#0F172A]"
                  >
                    {isBulkReminder
                      ? "Send WhatsApp Fee Reminders"
                      : "Send WhatsApp Fee Reminder"}
                  </h3>
                  <p className="truncate text-[13px] text-[#64748B]">
                    {isBulkReminder && reminderPreviewStudent
                      ? `${reminderTotal} parents with pending fees · one personalised message each`
                      : reminderPreviewStudent
                        ? `To parent: ${reminderPreviewStudent.parentName} · ${reminderPreviewStudent.name} (${reminderPreviewStudent.className})`
                        : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeReminderModal}
                disabled={reminderPhase === "sending"}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Close fee reminder"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto px-6 py-5">
              {reminderPhase === "partial" && reminderResult ? (
                <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" />
                    <div className="min-w-0">
                      <p className="text-[15px] font-bold text-[#78350F]">
                        Only part of the batch was sent
                      </p>
                      <p
                        id="reminder-partial-summary"
                        className="mt-1 text-[13.5px] leading-relaxed text-[#78350F]"
                      >
                        {reminderResult.sent} of {reminderResult.total}{" "}
                        reminders were delivered. {reminderResult.failed} could
                        not be sent and can be retried without messaging the
                        others again.
                      </p>
                    </div>
                  </div>
                  <ul className="mt-3 max-h-40 space-y-1 overflow-y-auto rounded-lg border border-[#FDE68A] bg-white/70 p-3 text-[13px] text-[#78350F]">
                    {reminderRetryStudents.map((student) => (
                      <li
                        key={student.id}
                        className="flex items-center justify-between gap-3"
                      >
                        <span className="truncate font-medium">
                          {student.name}
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {formatINR(
                            Math.max(0, student.totalFee - student.paidFee)
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <>
                  {isBulkReminder && (
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
                          <Users className="h-4 w-4 text-[#1B365D]" />
                          {isRetryingReminder
                            ? `Still to send (${reminderTargetsCount})`
                            : `Recipients (${reminderTargetsCount})`}
                        </p>
                        <p className="text-[13px] font-semibold text-[#B91C1C] tabular-nums">
                          Total due: {formatINR(reminderDisplayTotal)}
                        </p>
                      </div>
                      <ul className="mt-3 max-h-44 divide-y divide-[#E2E8F0] overflow-y-auto rounded-lg border border-[#E2E8F0] bg-white">
                        {reminderDisplayStudents.map((student) => (
                          <li
                            key={student.id}
                            className="flex items-center justify-between gap-3 px-3 py-2"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[13.5px] font-semibold text-[#0F172A]">
                                {student.name}
                              </p>
                              <p className="truncate text-[12px] text-[#64748B]">
                                {student.className} · Roll {student.rollNo} ·{" "}
                                {student.parentName}
                              </p>
                            </div>
                            <span className="shrink-0 text-[13.5px] font-bold text-[#B91C1C] tabular-nums">
                              {formatINR(
                                Math.max(0, student.totalFee - student.paidFee)
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-[#166534]">
                      {isBulkReminder
                        ? `Sample message preview — ${reminderPreviewStudent?.name ?? ""}`
                        : "Message preview"}
                    </p>
                    <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-[#0F172A]">
                      {renderWhatsAppPreview(reminderMessage)}
                    </p>
                    {isBulkReminder && (
                      <p className="mt-3 border-t border-[#BBF7D0] pt-2.5 text-[12.5px] leading-relaxed text-[#166534]">
                        Every parent on the list receives their own version of
                        this message with their child&apos;s name and exact
                        balance due.
                      </p>
                    )}
                  </div>
                </>
              )}

              <div className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B365D]" />
                <p className="text-[12.5px] leading-relaxed text-[#475569]">
                  <span className="font-semibold text-[#0F172A]">
                    Automatic delivery.
                  </span>{" "}
                  Reminders are sent privately from the school&apos;s connected
                  WhatsApp line. No number entry and no WhatsApp window is
                  needed on this device.
                </p>
              </div>

              {reminderError && reminderPhase !== "sending" && (
                <div
                  id="reminder-send-error"
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3"
                >
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" />
                  <p className="text-[13px] font-medium leading-relaxed text-[#B91C1C]">
                    {reminderError}
                  </p>
                </div>
              )}

              {reminderPhase === "sending" && (
                <div
                  id="reminder-sending-status"
                  role="status"
                  aria-live="polite"
                  className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#1D4ED8]" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-semibold text-[#1E3A8A]">
                        {isBulkReminder
                          ? `Sending ${reminderTargetsCount} reminder${
                              reminderTargetsCount === 1 ? "" : "s"
                            }…`
                          : "Sending reminder…"}
                      </p>
                      <p className="text-[12.5px] text-[#3B5B8C] tabular-nums">
                        Delivering through WhatsApp · {sendingSeconds}s elapsed
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#DBEAFE]">
                    <div className="h-full w-1/2 animate-pulse rounded-full bg-[#2563EB]" />
                  </div>
                  {isBulkReminder && reminderTargetsCount > 1 && (
                    <p className="mt-2 text-[12px] leading-relaxed text-[#3B5B8C]">
                      Bulk reminders are sent one at a time with a short gap
                      between messages, so this can take a few seconds.
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
              <p className="min-w-[200px] flex-1 text-[12.5px] leading-relaxed text-[#64748B]">
                {reminderPhase === "partial"
                  ? "Delivered reminders are already logged. Retry only the failed ones."
                  : reminderPhase === "sending"
                    ? "Please keep this window open until delivery finishes."
                    : isRetryingReminder
                      ? `Only the ${reminderTargetsCount} failed reminder${
                          reminderTargetsCount === 1 ? "" : "s"
                        } will be retried.`
                      : "Pressing send delivers the message immediately. Nothing opens on this device."}
              </p>
              <div className="flex items-center gap-2.5">
                {reminderPhase === "partial" ? (
                  <>
                    <button
                      type="button"
                      onClick={closeReminderModal}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-[14px] font-semibold text-[#334155] hover:bg-[#F1F5F9] cursor-pointer"
                    >
                      Close
                    </button>
                    <button
                      id="confirm-send-reminder"
                      type="button"
                      onClick={handleConfirmSendReminder}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#16A34A] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#15803D] cursor-pointer"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Retry {reminderResult?.failed ?? 0} Failed
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={closeReminderModal}
                      disabled={reminderPhase === "sending"}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-[14px] font-semibold text-[#334155] hover:bg-[#F1F5F9] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      id="confirm-send-reminder"
                      type="button"
                      onClick={handleConfirmSendReminder}
                      disabled={reminderPhase === "sending"}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#16A34A] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#15803D] cursor-pointer disabled:cursor-wait disabled:bg-[#15803D]/80"
                    >
                      {reminderPhase === "sending" ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : reminderError || isRetryingReminder ? (
                        <RefreshCw className="h-4 w-4" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      {reminderPhase === "sending"
                        ? isBulkReminder
                          ? `Sending ${reminderTargetsCount} reminder${
                              reminderTargetsCount === 1 ? "" : "s"
                            }…`
                          : "Sending reminder…"
                        : isRetryingReminder
                          ? `Retry ${reminderTargetsCount} Failed`
                          : reminderError
                            ? isBulkReminder
                              ? `Try Again (${reminderTargetsCount})`
                              : "Try Again"
                            : isBulkReminder
                              ? `Send All ${reminderTotal} Reminder${
                                  reminderTotal === 1 ? "" : "s"
                                }`
                              : "Send Reminder"}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3B: Preview-only Automatic Reminder Schedule */}
      {isScheduleModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          onClick={() => setIsScheduleModalOpen(false)}
        >
          <form
            id="auto-reminder-dialog"
            onSubmit={handleSaveSchedule}
            className="flex max-h-[calc(100vh-2rem)] w-full max-w-lg flex-col rounded-xl border border-[#E2E8F0] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="auto-reminder-title"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-6 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#1B365D]">
                  <CalendarClock className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="auto-reminder-title"
                    className="text-[17px] font-bold text-[#0F172A]"
                  >
                    Automatic Fee Reminders
                  </h3>
                  <p className="truncate text-[13px] text-[#64748B]">
                    Preview-only plan for recurring reminders
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(false)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] cursor-pointer"
                aria-label="Close automatic reminder settings"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto px-6 py-5">
              <div className="flex items-start gap-3 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                <p className="text-[12.5px] leading-relaxed text-[#78350F]">
                  This plan is a demo preview. Saving it does not schedule any
                  background job and no message is sent automatically. In this
                  demo, reminders go out only when you press{" "}
                  <span className="font-semibold">Send Reminder</span> or{" "}
                  <span className="font-semibold">Send to All</span>.
                </p>
              </div>

              <fieldset>
                <legend className="text-[13px] font-semibold text-[#0F172A]">
                  Frequency
                </legend>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(["Daily", "Weekly", "Monthly"] as const).map((frequency) => {
                    const selected = scheduleDraft.frequency === frequency;
                    return (
                      <button
                        key={frequency}
                        id={`auto-reminder-frequency-${frequency.toLowerCase()}`}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          setScheduleDraft((draft) => ({
                            ...draft,
                            frequency,
                          }))
                        }
                        className={`rounded-lg border px-3 py-2.5 text-[14px] font-semibold cursor-pointer ${
                          selected
                            ? "border-[#1B365D] bg-[#1B365D] text-white"
                            : "border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]"
                        }`}
                      >
                        {frequency}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                {scheduleDraft.frequency === "Weekly" && (
                  <div>
                    <label
                      htmlFor="auto-reminder-weekday"
                      className="text-[13px] font-semibold text-[#0F172A]"
                    >
                      Send on
                    </label>
                    <select
                      id="auto-reminder-weekday"
                      value={scheduleDraft.weekday}
                      onChange={(e) =>
                        setScheduleDraft((draft) => ({
                          ...draft,
                          weekday: Number(e.target.value),
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-[14px] text-[#0F172A] outline-none focus:border-[#1B365D] focus:ring-2 focus:ring-[#DBEAFE]"
                    >
                      {WEEKDAY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {scheduleDraft.frequency === "Monthly" && (
                  <div>
                    <label
                      htmlFor="auto-reminder-day"
                      className="text-[13px] font-semibold text-[#0F172A]"
                    >
                      Day of month
                    </label>
                    <select
                      id="auto-reminder-day"
                      value={scheduleDraft.dayOfMonth}
                      onChange={(e) =>
                        setScheduleDraft((draft) => ({
                          ...draft,
                          dayOfMonth: Number(e.target.value),
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-[14px] text-[#0F172A] outline-none focus:border-[#1B365D] focus:ring-2 focus:ring-[#DBEAFE]"
                    >
                      {MONTH_DAY_OPTIONS.map((day) => (
                        <option key={day} value={day}>
                          Day {day}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auto-reminder-time"
                    className="text-[13px] font-semibold text-[#0F172A]"
                  >
                    Send time
                  </label>
                  <input
                    id="auto-reminder-time"
                    type="time"
                    required
                    value={scheduleDraft.time}
                    onChange={(e) =>
                      setScheduleDraft((draft) => ({
                        ...draft,
                        time: e.target.value,
                      }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-[14px] text-[#0F172A] outline-none focus:border-[#1B365D] focus:ring-2 focus:ring-[#DBEAFE]"
                  />
                  <p className="mt-1.5 text-[12px] text-[#64748B]">
                    School local time (24-hour clock).
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-[12px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Plan summary
                </p>
                <p
                  id="auto-reminder-summary"
                  className="mt-1 text-[15px] font-semibold text-[#0F172A]"
                >
                  {describeAutoReminderSchedule(scheduleDraft)}
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#64748B]">
                  Would remind {pendingStudents.length} parent
                  {pendingStudents.length === 1 ? "" : "s"} with pending fees (
                  {formatINR(pendingFeesSummary.totalPending)} total due) if
                  automatic sending were enabled.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
              <div>
                {autoSchedule && (
                  <button
                    id="auto-reminder-remove"
                    type="button"
                    onClick={handleClearSchedule}
                    className="rounded-lg px-3 py-2.5 text-[14px] font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    Remove Plan
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(false)}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-[14px] font-semibold text-[#334155] hover:bg-[#F1F5F9] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="auto-reminder-save"
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1B365D] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#142A4A] cursor-pointer"
                >
                  <CalendarClock className="h-4 w-4" />
                  Save Plan (Preview)
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 4: Printable Fee Receipt Modal (when fee recorded) */}
      <FeeReceiptModalWrapper
        onClose={closeReceiptModal}
        schoolName={data.schoolName}
        principalName={data.principalName}
      />
    </div>
  );
}

function FeeReceiptModalWrapper({
  onClose,
  schoolName,
  principalName,
}: {
  onClose: () => void;
  schoolName: string;
  principalName: string;
}) {
  const { activeReceipt } = useSchool();

  useEffect(() => {
    if (!activeReceipt) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeReceipt, onClose]);

  if (!activeReceipt) return null;

  return (
    <div
      className="print-only-container fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/45 p-4"
      onClick={onClose}
    >
      <div
        className="print-sheet my-auto w-full max-w-xl rounded-xl border border-[#E2E8F0] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Action Bar (Hidden on Print) */}
        <div className="no-print flex items-center justify-between gap-4 rounded-t-xl border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-3.5">
          <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#15803D]">
            <Check className="h-4 w-4 shrink-0" />
            Payment Recorded — Official Fee Receipt
          </span>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B365D] px-4 py-2 text-[14px] font-medium text-white hover:bg-[#152A4A] cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Print Receipt
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="rounded-lg p-2 text-[#64748B] hover:bg-slate-200/70 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Body */}
        <div className="p-7 text-[#0F172A]">
          <div className="border-b-2 border-[#1B365D] pb-4 text-center">
            <h2 className="text-[20px] font-bold text-[#1B365D]">
              {schoolName}
            </h2>
            <p className="mt-1 text-[13px] font-semibold uppercase tracking-widest text-[#64748B]">
              Official Fee Receipt
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-y-2.5 gap-x-6 text-[14px]">
            <div>
              <span className="text-[#64748B]">Receipt No: </span>
              <span className="font-semibold tabular-nums">
                {activeReceipt.receiptNo}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[#64748B]">Date: </span>
              <span className="font-semibold">{activeReceipt.dateLabel}</span>
            </div>
            <div>
              <span className="text-[#64748B]">Student: </span>
              <span className="font-semibold">
                {activeReceipt.studentName}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[#64748B]">Class &amp; Roll: </span>
              <span className="font-medium">
                {activeReceipt.className} ({activeReceipt.rollNo})
              </span>
            </div>
            <div className="col-span-2">
              <span className="text-[#64748B]">Parent Name: </span>
              <span className="font-medium">{activeReceipt.parentName}</span>
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2.5 text-[15px]">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[#334155]">
                Amount Paid ({activeReceipt.mode}
                {activeReceipt.referenceNote
                  ? ` · ${activeReceipt.referenceNote}`
                  : ""}
                )
              </span>
              <span className="text-[20px] font-bold text-[#15803D] tabular-nums">
                {formatINR(activeReceipt.amountPaid)}
              </span>
            </div>
            <p className="text-[13px] text-[#475569]">
              {numberToIndianWords(activeReceipt.amountPaid)}
            </p>
            <div className="border-t border-[#E2E8F0] pt-2.5 flex items-center justify-between text-[14px]">
              <span className="text-[#64748B]">
                Total Quarter Fee: {formatINR(activeReceipt.totalFee)}
              </span>
              <span className="font-semibold text-[#0F172A] tabular-nums">
                Remaining Balance:{" "}
                {formatINR(activeReceipt.remainingBalance)}
              </span>
            </div>
          </div>

          <div className="mt-9 flex items-end justify-between text-[13px] text-[#475569]">
            <span>Received in {activeReceipt.mode}</span>
            <div className="text-center">
              <div className="w-44 border-t border-[#94A3B8] pt-1.5 font-medium text-[#1B365D]">
                {principalName} / Accounts
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
