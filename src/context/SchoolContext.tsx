"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  calculateAllStaffSalaries,
  calculatePendingFeesSummary,
  calculateStaffSalary,
  deriveTodayStatus,
} from "@/lib/salary";
import {
  calculateInclusiveDays,
  formatINR,
  formatTime12h,
  getNowTimeLabel,
} from "@/lib/format";
import {
  createInitialSeedData,
  PRIYA_NAIR_ID,
} from "@/data/seedData";
import {
  ChangeCategory,
  ChangeLogEntry,
  ClassName,
  FeeReceipt,
  LeaveRequest,
  PaymentMode,
  PrincipalPage,
  SalaryBreakdown,
  SalaryRules,
  SchoolData,
  StaffMember,
  StaffStatus,
  StudentAttendanceStatus,
  TeacherPage,
  ToastMessage,
  UserRole,
} from "@/types/school";

const STORAGE_KEY = "metaract_schooldesk_state_v1";

interface SchoolContextValue {
  data: SchoolData;
  isHydrated: boolean;

  // Role & Navigation
  viewRole: UserRole;
  setViewRole: (role: UserRole) => void;
  principalPage: PrincipalPage;
  setPrincipalPage: (page: PrincipalPage) => void;
  teacherPage: TeacherPage;
  setTeacherPage: (page: TeacherPage) => void;
  salaryTab: "sheet" | "leaves";
  setSalaryTab: (tab: "sheet" | "leaves") => void;
  studentsTab: "attendance" | "fees";
  setStudentsTab: (tab: "attendance" | "fees") => void;
  feeFilter: "All" | "Overdue" | "Partial" | "Paid";
  setFeeFilter: (filter: "All" | "Overdue" | "Partial" | "Paid") => void;
  highlightedLeaveId: string | null;
  clearHighlightedLeave: () => void;

  // Derived Computations (100% live-synced)
  salaryBreakdowns: Record<string, SalaryBreakdown>;
  salarySummary: {
    totalGross: number;
    totalCuts: number;
    totalNetPayable: number;
    staffWithCutsCount: number;
  };
  todayStaffSummary: {
    totalStaff: number;
    presentOnTime: number;
    lateCount: number;
    halfDayCount: number;
    absentCount: number;
  };
  pendingFeesSummary: ReturnType<typeof calculatePendingFeesSummary>;
  pendingLeavesCount: number;
  currentTeacher: StaffMember;
  currentTeacherBreakdown: SalaryBreakdown;

  // Overlay / Modal States
  activeMathStaffId: string | null;
  openMathModal: (staffId: string) => void;
  closeMathModal: () => void;

  activeSubstituteStaffId: string | null;
  openSubstituteDrawer: (staffId: string) => void;
  closeSubstituteDrawer: () => void;

  activePayslipStaffId: string | null;
  openPayslipModal: (staffId: string) => void;
  closePayslipModal: () => void;

  activeReceipt: FeeReceipt | null;
  openReceiptModal: (receipt: FeeReceipt) => void;
  closeReceiptModal: () => void;

  isSalaryRulesOpen: boolean;
  setIsSalaryRulesOpen: (open: boolean) => void;

  isChangeHistoryOpen: boolean;
  setIsChangeHistoryOpen: (open: boolean) => void;

  isSchoolCustomizerOpen: boolean;
  setIsSchoolCustomizerOpen: (open: boolean) => void;

  // Actions (all support Undo + Change History)
  setStaffTodayStatus: (staffId: string, status: StaffStatus) => void;
  updateSalaryRules: (nextRules: Partial<SalaryRules>, label: string) => void;
  assignSubstitute: (
    absentStaffId: string,
    periodId: string,
    substituteId: string
  ) => void;
  decideLeaveRequest: (
    leaveId: string,
    decision: "Approved (Paid)" | "Approved (Cut Salary)" | "Rejected"
  ) => void;
  submitTeacherLeaveRequest: (
    startDate: string,
    endDate: string,
    reason: string
  ) => void;
  setStudentTodayStatus: (
    studentId: string,
    status: StudentAttendanceStatus
  ) => void;
  markClassAllPresent: (className: ClassName) => void;
  saveClassAttendanceAndNotify: (className: ClassName) => {
    absentCount: number;
    presentCount: number;
  };
  collectStudentFee: (
    studentId: string,
    amount: number,
    mode: PaymentMode,
    referenceNote?: string
  ) => FeeReceipt | null;
  sendFeeReminder: (studentId: string) => void;
  sendBulkFeeReminders: (studentIds: string[], failedIds?: string[]) => void;
  updateSchoolProfile: (schoolName: string, principalName: string) => void;
  dismissDemoBanner: () => void;
  resetDemo: () => void;

  // Navigation shortcuts
  jumpToLeaveRequest: (leaveId: string) => void;
  jumpToFeeRegister: () => void;

  // Toast & Undo
  toast: ToastMessage | null;
  undoToast: () => void;
  dismissToast: () => void;
}

const SchoolContext = createContext<SchoolContextValue | null>(null);

function makeLogEntry(
  actor: string,
  actorRole: ChangeLogEntry["actorRole"],
  summary: string,
  category: ChangeCategory
): ChangeLogEntry {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: getNowTimeLabel(),
    actor,
    actorRole,
    summary,
    category,
  };
}

export function SchoolProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<SchoolData>(() => createInitialSeedData());
  const [isHydrated, setIsHydrated] = useState(false);

  const [viewRole, setViewRoleState] = useState<UserRole>("principal");
  const [principalPage, setPrincipalPage] = useState<PrincipalPage>("today");
  const [teacherPage, setTeacherPage] = useState<TeacherPage>("my-salary");
  const [salaryTab, setSalaryTab] = useState<"sheet" | "leaves">("sheet");
  const [studentsTab, setStudentsTab] = useState<"attendance" | "fees">(
    "attendance"
  );
  const [feeFilter, setFeeFilter] = useState<
    "All" | "Overdue" | "Partial" | "Paid"
  >("All");
  const [highlightedLeaveId, setHighlightedLeaveId] = useState<string | null>(
    null
  );

  // Modals & Drawers
  const [activeMathStaffId, setActiveMathStaffId] = useState<string | null>(
    null
  );
  const [activeSubstituteStaffId, setActiveSubstituteStaffId] = useState<
    string | null
  >(null);
  const [activePayslipStaffId, setActivePayslipStaffId] = useState<
    string | null
  >(null);
  const [activeReceipt, setActiveReceipt] = useState<FeeReceipt | null>(null);
  const [isSalaryRulesOpen, setIsSalaryRulesOpen] = useState(false);
  const [isChangeHistoryOpen, setIsChangeHistoryOpen] = useState(false);
  const [isSchoolCustomizerOpen, setIsSchoolCustomizerOpen] = useState(false);

  // Toast
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (text: string, undoSnapshot?: SchoolData) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      const nextToast: ToastMessage = {
        id: `toast-${Date.now()}`,
        text,
        canUndo: Boolean(undoSnapshot),
        undoSnapshot,
      };
      setToast(nextToast);
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 8500);
    },
    []
  );

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  }, []);

  const undoToast = useCallback(() => {
    if (!toast?.undoSnapshot) return;
    const snapshot = toast.undoSnapshot;
    setData(snapshot);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      } catch {
        // Ignore storage quota issues
      }
    }
    showToast("Last change undone — previous data restored.");
  }, [toast, showToast]);

  // Hydrate from localStorage on mount without synchronous setState in effect
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as SchoolData;
          if (
            parsed &&
            Array.isArray(parsed.staff) &&
            parsed.staff.length > 0 &&
            Array.isArray(parsed.students)
          ) {
            setData(parsed);
          }
        }
      } catch {
        // Fall back to seed data
      }
      setIsHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Persist changes to localStorage
  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage errors
    }
  }, [data, isHydrated]);

  // Switch role cleanly (also closes principal-only drawers)
  const setViewRole = useCallback((role: UserRole) => {
    setViewRoleState(role);
    setActiveSubstituteStaffId(null);
    setIsSalaryRulesOpen(false);
  }, []);

  // Live Derived Computations
  const salaryBreakdowns = useMemo(
    () =>
      calculateAllStaffSalaries(
        data.staff,
        data.salaryRules,
        data.leaveRequests
      ),
    [data.staff, data.salaryRules, data.leaveRequests]
  );

  const salarySummary = useMemo(() => {
    let totalGross = 0;
    let totalCuts = 0;
    let staffWithCutsCount = 0;
    for (const member of data.staff) {
      const b = salaryBreakdowns[member.id];
      if (!b) continue;
      totalGross += b.baseSalary;
      totalCuts += b.totalDeduction;
      if (b.totalDeduction > 0) staffWithCutsCount += 1;
    }
    return {
      totalGross,
      totalCuts,
      totalNetPayable: totalGross - totalCuts,
      staffWithCutsCount,
    };
  }, [data.staff, salaryBreakdowns]);

  const todayStaffSummary = useMemo(() => {
    let presentOnTime = 0;
    let lateCount = 0;
    let halfDayCount = 0;
    let absentCount = 0;
    for (const member of data.staff) {
      const status = deriveTodayStatus(member, data.salaryRules);
      if (status === "Present") presentOnTime += 1;
      else if (status === "Late") lateCount += 1;
      else if (status === "Half-Day") halfDayCount += 1;
      else absentCount += 1;
    }
    return {
      totalStaff: data.staff.length,
      presentOnTime,
      lateCount,
      halfDayCount,
      absentCount,
    };
  }, [data.staff, data.salaryRules]);

  const pendingFeesSummary = useMemo(
    () => calculatePendingFeesSummary(data.students),
    [data.students]
  );

  const pendingLeavesCount = useMemo(
    () => data.leaveRequests.filter((lr) => lr.status === "Pending").length,
    [data.leaveRequests]
  );

  const currentTeacher = useMemo(
    () =>
      data.staff.find((s) => s.id === PRIYA_NAIR_ID) ?? data.staff[0],
    [data.staff]
  );

  const currentTeacherBreakdown = useMemo(
    () => salaryBreakdowns[currentTeacher.id],
    [salaryBreakdowns, currentTeacher.id]
  );

  // Actions
  const setStaffTodayStatus = useCallback(
    (staffId: string, status: StaffStatus) => {
      const prevData = data;
      const target = data.staff.find((s) => s.id === staffId);
      if (!target) return;

      const currentStatus = deriveTodayStatus(target, data.salaryRules);
      if (currentStatus === status) return;

      const updatedStaff = data.staff.map((member) => {
        if (member.id !== staffId) return member;
        let nextCheckIn = member.todayCheckIn;
        if (status === "Absent") {
          nextCheckIn = null;
        } else if (status === "Present") {
          nextCheckIn =
            member.todayCheckIn &&
            member.todayCheckIn <= data.salaryRules.lateAfterTime
              ? member.todayCheckIn
              : "07:55";
        } else if (status === "Late") {
          nextCheckIn =
            member.todayCheckIn &&
            member.todayCheckIn > data.salaryRules.lateAfterTime
              ? member.todayCheckIn
              : "08:20";
        } else if (status === "Half-Day") {
          nextCheckIn = member.todayCheckIn ?? "08:00";
        }
        return {
          ...member,
          todayCheckIn: nextCheckIn,
          todayOverride: status,
        };
      });

      const updatedMember = updatedStaff.find((s) => s.id === staffId)!;
      const nextBreakdown = calculateStaffSalary(
        updatedMember,
        data.salaryRules,
        data.leaveRequests
      );

      const prevBreakdown = salaryBreakdowns[staffId];
      const diffCut =
        nextBreakdown.totalDeduction - (prevBreakdown?.totalDeduction ?? 0);

      let toastText = `${target.name} marked ${status}`;
      if (status === "Absent" && diffCut > 0) {
        toastText = `${target.name} marked Absent • ${formatINR(diffCut)} deducted from Dec salary`;
      } else if (status === "Absent") {
        toastText = `${target.name} marked Absent • 1 day cut under current rule`;
      } else if (diffCut < 0) {
        toastText = `${target.name} marked ${status} • ${formatINR(Math.abs(diffCut))} salary cut removed`;
      } else if (diffCut > 0) {
        toastText = `${target.name} marked ${status} • Dec deduction now ${formatINR(nextBreakdown.totalDeduction)}`;
      }

      const logEntry = makeLogEntry(
        data.principalName,
        "Principal",
        `${target.name} marked ${status} (Dec deduction: ${formatINR(nextBreakdown.totalDeduction)})`,
        "Attendance"
      );

      setData({
        ...data,
        staff: updatedStaff,
        changeHistory: [logEntry, ...data.changeHistory],
      });
      showToast(toastText, prevData);
    },
    [data, salaryBreakdowns, showToast]
  );

  const updateSalaryRules = useCallback(
    (nextRules: Partial<SalaryRules>, label: string) => {
      const prevData = data;
      const mergedRules: SalaryRules = {
        ...data.salaryRules,
        ...nextRules,
      };

      // If lateAfterTime changed, reset Present/Late manual overrides so check-in times re-evaluate live
      const shouldReevaluateTime =
        nextRules.lateAfterTime !== undefined &&
        nextRules.lateAfterTime !== data.salaryRules.lateAfterTime;

      const updatedStaff = shouldReevaluateTime
        ? data.staff.map((member) =>
            member.todayOverride === "Present" ||
            member.todayOverride === "Late"
              ? { ...member, todayOverride: null }
              : member
          )
        : data.staff;

      const nextBreakdowns = calculateAllStaffSalaries(
        updatedStaff,
        mergedRules,
        data.leaveRequests
      );
      const nextTotalCuts = Object.values(nextBreakdowns).reduce(
        (sum, b) => sum + b.totalDeduction,
        0
      );

      const logEntry = makeLogEntry(
        data.principalName,
        "Principal",
        `Salary Cut Rule changed: ${label} (Monthly cuts now ${formatINR(nextTotalCuts)})`,
        "Salary Rules"
      );

      setData({
        ...data,
        salaryRules: mergedRules,
        staff: updatedStaff,
        changeHistory: [logEntry, ...data.changeHistory],
      });

      showToast(
        `Rule updated: ${label} • Total cuts now ${formatINR(nextTotalCuts)}`,
        prevData
      );
    },
    [data, showToast]
  );

  const assignSubstitute = useCallback(
    (absentStaffId: string, periodId: string, substituteId: string) => {
      const prevData = data;
      const absentTeacher = data.staff.find((s) => s.id === absentStaffId);
      const substitute = data.staff.find((s) => s.id === substituteId);
      if (!absentTeacher || !substitute) return;

      const period = absentTeacher.todayPeriods.find((p) => p.id === periodId);
      if (!period) return;

      const updatedStaff = data.staff.map((member) => {
        if (member.id !== absentStaffId) return member;
        return {
          ...member,
          todayPeriods: member.todayPeriods.map((p) =>
            p.id === periodId
              ? { ...p, assignedSubstituteId: substituteId }
              : p
          ),
        };
      });

      const logEntry = makeLogEntry(
        data.principalName,
        "Principal",
        `Assigned ${substitute.name} as substitute for ${absentTeacher.name} (${period.periodLabel} · ${period.className} ${period.subject})`,
        "Substitute"
      );

      setData({
        ...data,
        staff: updatedStaff,
        changeHistory: [logEntry, ...data.changeHistory],
      });

      showToast(
        `${substitute.name} assigned to ${period.periodLabel} (${period.className} ${period.subject})`,
        prevData
      );
    },
    [data, showToast]
  );

  const decideLeaveRequest = useCallback(
    (
      leaveId: string,
      decision: "Approved (Paid)" | "Approved (Cut Salary)" | "Rejected"
    ) => {
      const prevData = data;
      const targetLeave = data.leaveRequests.find((lr) => lr.id === leaveId);
      if (!targetLeave) return;

      const staffMember = data.staff.find((s) => s.id === targetLeave.staffId);
      const dailyRate = staffMember ? staffMember.monthlySalary / 30 : 0;
      const cutAmount = Math.round(dailyRate * targetLeave.days);

      const updatedLeaves = data.leaveRequests.map((lr) =>
        lr.id === leaveId
          ? { ...lr, status: decision, decidedBy: data.principalName }
          : lr
      );

      const updatedStaff =
        decision === "Approved (Cut Salary)"
          ? data.staff.map((s) =>
              s.id === targetLeave.staffId
                ? {
                    ...s,
                    priorMonthCounts: {
                      ...s.priorMonthCounts,
                      present: Math.max(0, s.priorMonthCounts.present - targetLeave.days),
                    },
                  }
                : s
            )
          : data.staff;

      const logEntry = makeLogEntry(
        data.principalName,
        "Principal",
        `Leave ${decision.toLowerCase()}: ${targetLeave.staffName} (${targetLeave.days} day${targetLeave.days > 1 ? "s" : ""})${
          decision === "Approved (Cut Salary)"
            ? ` — ${formatINR(cutAmount)} salary cut applied`
            : ""
        }`,
        "Leave"
      );

      setData({
        ...data,
        leaveRequests: updatedLeaves,
        staff: updatedStaff,
        changeHistory: [logEntry, ...data.changeHistory],
      });

      let toastText = `${targetLeave.staffName}'s leave marked ${decision}`;
      if (decision === "Approved (Paid)") {
        toastText = `${targetLeave.staffName}'s leave approved (Paid) • ₹0 deducted`;
      } else if (decision === "Approved (Cut Salary)") {
        toastText = `${targetLeave.staffName}'s leave approved • ${formatINR(cutAmount)} added to Dec salary cut`;
      } else {
        toastText = `${targetLeave.staffName}'s leave request rejected`;
      }
      showToast(toastText, prevData);
    },
    [data, showToast]
  );

  const submitTeacherLeaveRequest = useCallback(
    (startDate: string, endDate: string, reason: string) => {
      const prevData = data;
      const days = calculateInclusiveDays(startDate, endDate);
      const trimmedReason = reason.trim();
      if (!trimmedReason) return;

      const newRequest: LeaveRequest = {
        id: `leave-${Date.now()}`,
        staffId: currentTeacher.id,
        staffName: currentTeacher.name,
        staffRole: currentTeacher.role,
        startDate,
        endDate,
        days,
        reason: trimmedReason,
        appliedOn: "26 Dec 2026",
        status: "Pending",
      };

      const logEntry = makeLogEntry(
        currentTeacher.name,
        "Teacher",
        `Applied for ${days}-day leave (${startDate} to ${endDate}): "${trimmedReason}"`,
        "Leave"
      );

      setData({
        ...data,
        leaveRequests: [newRequest, ...data.leaveRequests],
        changeHistory: [logEntry, ...data.changeHistory],
      });

      showToast(
        `Leave request submitted (${days} day${days > 1 ? "s" : ""}) • Sent to ${data.principalName}`,
        prevData
      );
    },
    [data, currentTeacher, showToast]
  );

  const setStudentTodayStatus = useCallback(
    (studentId: string, status: StudentAttendanceStatus) => {
      setData((prev) => ({
        ...prev,
        students: prev.students.map((stu) =>
          stu.id === studentId ? { ...stu, todayStatus: status } : stu
        ),
      }));
    },
    []
  );

  const markClassAllPresent = useCallback(
    (className: ClassName) => {
      const prevData = data;
      const absentStudents = data.students.filter(
        (s) => s.className === className && s.todayStatus === "Absent"
      );
      if (absentStudents.length === 0) {
        showToast(`All students in ${className} are already marked Present.`);
        return;
      }

      const updatedStudents = data.students.map((stu) =>
        stu.className === className
          ? { ...stu, todayStatus: "Present" as StudentAttendanceStatus }
          : stu
      );

      const actorName =
        viewRole === "teacher" ? currentTeacher.name : data.principalName;
      const actorRole: ChangeLogEntry["actorRole"] =
        viewRole === "teacher" ? "Teacher" : "Principal";

      const logEntry = makeLogEntry(
        actorName,
        actorRole,
        `Marked all students Present in ${className} (${absentStudents.length} updated)`,
        "Class Attendance"
      );

      setData({
        ...data,
        students: updatedStudents,
        changeHistory: [logEntry, ...data.changeHistory],
      });
      showToast(
        `All 12 students in ${className} marked Present`,
        prevData
      );
    },
    [data, viewRole, currentTeacher, showToast]
  );

  const saveClassAttendanceAndNotify = useCallback(
    (className: ClassName) => {
      const prevData = data;
      const classStudents = data.students.filter(
        (s) => s.className === className
      );
      const absentStudents = classStudents.filter(
        (s) => s.todayStatus === "Absent"
      );
      const presentCount = classStudents.length - absentStudents.length;

      const actorName =
        viewRole === "teacher" ? currentTeacher.name : data.principalName;
      const actorRole: ChangeLogEntry["actorRole"] =
        viewRole === "teacher" ? "Teacher" : "Principal";

      const summary =
        absentStudents.length > 0
          ? `${className} attendance saved (${presentCount} Present, ${absentStudents.length} Absent) — WhatsApp alerts queued for ${absentStudents.map((s) => s.name).join(", ")}`
          : `${className} attendance saved — all ${presentCount} students Present`;

      const logEntry = makeLogEntry(
        actorName,
        actorRole,
        summary,
        "Class Attendance"
      );

      setData({
        ...data,
        changeHistory: [logEntry, ...data.changeHistory],
      });

      showToast(
        absentStudents.length > 0
          ? `${className} saved • ${absentStudents.length} parent WhatsApp alert${absentStudents.length > 1 ? "s" : ""} ready`
          : `${className} attendance saved • All ${presentCount} students present`,
        prevData
      );

      return { absentCount: absentStudents.length, presentCount };
    },
    [data, viewRole, currentTeacher, showToast]
  );

  const collectStudentFee = useCallback(
    (
      studentId: string,
      amount: number,
      mode: PaymentMode,
      referenceNote?: string
    ): FeeReceipt | null => {
      const prevData = data;
      const student = data.students.find((s) => s.id === studentId);
      if (!student || amount <= 0) return null;

      const balanceBefore = Math.max(0, student.totalFee - student.paidFee);
      const actualAmount = Math.min(amount, balanceBefore);
      if (actualAmount <= 0) return null;

      const nextPaid = student.paidFee + actualAmount;
      const remainingBalance = Math.max(0, student.totalFee - nextPaid);

      const updatedStudents = data.students.map((s) =>
        s.id === studentId
          ? {
              ...s,
              paidFee: nextPaid,
              lastPaymentMode: mode,
              lastPaymentDate: "26 Dec 2026",
            }
          : s
      );

      const receiptNo = `SD-2026-${String(1041 + data.changeHistory.length)}`;
      const receipt: FeeReceipt = {
        receiptNo,
        studentId: student.id,
        studentName: student.name,
        className: student.className,
        rollNo: student.rollNo,
        parentName: student.parentName,
        amountPaid: actualAmount,
        totalFee: student.totalFee,
        remainingBalance,
        mode,
        referenceNote: referenceNote?.trim() || undefined,
        dateLabel: "26 December 2026",
        timeLabel: getNowTimeLabel(),
      };

      const logEntry = makeLogEntry(
        "Ramesh Tiwari",
        "Office Clerk",
        `Fee collected: ${formatINR(actualAmount)} from ${student.name} (${student.className}) via ${mode} — Receipt ${receiptNo}`,
        "Fees"
      );

      setData({
        ...data,
        students: updatedStudents,
        changeHistory: [logEntry, ...data.changeHistory],
      });

      setActiveReceipt(receipt);
      showToast(
        `Fee recorded: ${formatINR(actualAmount)} from ${student.name} (${mode})`,
        prevData
      );

      return receipt;
    },
    [data, showToast]
  );

  const sendFeeReminder = useCallback(
    (studentId: string) => {
      const student = data.students.find((s) => s.id === studentId);
      if (!student) return;
      const balance = Math.max(0, student.totalFee - student.paidFee);
      if (balance <= 0) return;

      const logEntry = makeLogEntry(
        "Ramesh Tiwari",
        "Office Clerk",
        `Fee reminder sent on WhatsApp for ${student.parentName} (${student.name}, ${student.className}) for ${formatINR(balance)} due`,
        "Fees"
      );

      setData({
        ...data,
        changeHistory: [logEntry, ...data.changeHistory],
      });

      showToast(
        `WhatsApp reminder sent for ${student.name} (${formatINR(balance)} due)`
      );
    },
    [data, showToast]
  );

  const sendBulkFeeReminders = useCallback(
    (studentIds: string[], failedIds: string[] = []) => {
      const sentStudents = data.students.filter((s) => studentIds.includes(s.id));
      if (sentStudents.length === 0) return;

      const totalDue = sentStudents.reduce(
        (sum, s) => sum + Math.max(0, s.totalFee - s.paidFee),
        0
      );
      const failedCount = failedIds.filter((id) => !studentIds.includes(id)).length;
      const baseSummary = `${sentStudents.length} fee reminder${
        sentStudents.length === 1 ? "" : "s"
      } sent on WhatsApp (${formatINR(totalDue)} total due)`;
      const logEntry = makeLogEntry(
        "Ramesh Tiwari",
        "Office Clerk",
        failedCount > 0
          ? `${baseSummary}; ${failedCount} could not be sent`
          : baseSummary,
        "Fees"
      );

      setData({
        ...data,
        changeHistory: [logEntry, ...data.changeHistory],
      });

      showToast(
        failedCount > 0
          ? `${sentStudents.length} reminder${
              sentStudents.length === 1 ? "" : "s"
            } sent, ${failedCount} failed`
          : `${sentStudents.length} WhatsApp fee reminder${
              sentStudents.length === 1 ? "" : "s"
            } delivered (${formatINR(totalDue)} total due)`
      );
    },
    [data, showToast]
  );

  const updateSchoolProfile = useCallback(
    (schoolName: string, principalName: string) => {
      const prevData = data;
      const cleanSchool = schoolName.trim() || data.schoolName;
      const cleanPrincipal = principalName.trim() || data.principalName;

      const logEntry = makeLogEntry(
        cleanPrincipal,
        "Principal",
        `School details updated to "${cleanSchool}" • "${cleanPrincipal}"`,
        "School Profile"
      );

      setData({
        ...data,
        schoolName: cleanSchool,
        principalName: cleanPrincipal,
        changeHistory: [logEntry, ...data.changeHistory],
      });
      showToast(`Updated header to "${cleanSchool}"`, prevData);
    },
    [data, showToast]
  );

  const dismissDemoBanner = useCallback(() => {
    setData((prev) => ({ ...prev, dismissedGuideBanner: true }));
  }, []);

  const resetDemo = useCallback(() => {
    const prevData = data;
    const fresh = createInitialSeedData();
    setData(fresh);
    setActiveMathStaffId(null);
    setActiveSubstituteStaffId(null);
    setActivePayslipStaffId(null);
    setActiveReceipt(null);
    setHighlightedLeaveId(null);
    setFeeFilter("All");
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      } catch {
        // Ignore
      }
    }
    showToast("Demo reset to fresh sample data", prevData);
  }, [data, showToast]);

  const jumpToLeaveRequest = useCallback((leaveId: string) => {
    setPrincipalPage("salary");
    setSalaryTab("leaves");
    setHighlightedLeaveId(leaveId);
  }, []);

  const jumpToFeeRegister = useCallback(() => {
    setPrincipalPage("students");
    setStudentsTab("fees");
    setFeeFilter("Overdue");
  }, []);

  const value: SchoolContextValue = {
    data,
    isHydrated,
    viewRole,
    setViewRole,
    principalPage,
    setPrincipalPage,
    teacherPage,
    setTeacherPage,
    salaryTab,
    setSalaryTab,
    studentsTab,
    setStudentsTab,
    feeFilter,
    setFeeFilter,
    highlightedLeaveId,
    clearHighlightedLeave: () => setHighlightedLeaveId(null),
    salaryBreakdowns,
    salarySummary,
    todayStaffSummary,
    pendingFeesSummary,
    pendingLeavesCount,
    currentTeacher,
    currentTeacherBreakdown,
    activeMathStaffId,
    openMathModal: (id) => setActiveMathStaffId(id),
    closeMathModal: () => setActiveMathStaffId(null),
    activeSubstituteStaffId,
    openSubstituteDrawer: (id) => setActiveSubstituteStaffId(id),
    closeSubstituteDrawer: () => setActiveSubstituteStaffId(null),
    activePayslipStaffId,
    openPayslipModal: (id) => setActivePayslipStaffId(id),
    closePayslipModal: () => setActivePayslipStaffId(null),
    activeReceipt,
    openReceiptModal: (receipt) => setActiveReceipt(receipt),
    closeReceiptModal: () => setActiveReceipt(null),
    isSalaryRulesOpen,
    setIsSalaryRulesOpen,
    isChangeHistoryOpen,
    setIsChangeHistoryOpen,
    isSchoolCustomizerOpen,
    setIsSchoolCustomizerOpen,
    setStaffTodayStatus,
    updateSalaryRules,
    assignSubstitute,
    decideLeaveRequest,
    submitTeacherLeaveRequest,
    setStudentTodayStatus,
    markClassAllPresent,
    saveClassAttendanceAndNotify,
    collectStudentFee,
    sendFeeReminder,
    sendBulkFeeReminders,
    updateSchoolProfile,
    dismissDemoBanner,
    resetDemo,
    jumpToLeaveRequest,
    jumpToFeeRegister,
    toast,
    undoToast,
    dismissToast,
  };

  return (
    <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>
  );
}

export function useSchool() {
  const ctx = useContext(SchoolContext);
  if (!ctx) {
    throw new Error("useSchool must be used inside SchoolProvider");
  }
  return ctx;
}

export { formatTime12h };
