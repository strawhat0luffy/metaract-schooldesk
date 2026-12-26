import {
  LeaveRequest,
  SalaryBreakdown,
  SalaryRules,
  StaffMember,
  StaffStatus,
  Student,
} from "@/types/school";
import { formatINR } from "./format";

export function deriveTodayStatus(
  staff: StaffMember,
  rules: SalaryRules
): StaffStatus {
  if (staff.todayOverride) {
    return staff.todayOverride;
  }
  if (!staff.todayCheckIn) {
    return "Absent";
  }
  // Compare "HH:MM" strings directly (lexicographical order works for zero-padded 24h times)
  if (staff.todayCheckIn > rules.lateAfterTime) {
    return "Late";
  }
  return "Present";
}

export function calculateStaffSalary(
  staff: StaffMember,
  rules: SalaryRules,
  leaveRequests: LeaveRequest[]
): SalaryBreakdown {
  const todayStatus = deriveTodayStatus(staff, rules);

  let totalPresent = staff.priorMonthCounts.present;
  let totalLate = staff.priorMonthCounts.late;
  let totalHalfDay = staff.priorMonthCounts.halfDay;
  let totalAbsent = staff.priorMonthCounts.absent;

  if (todayStatus === "Present") totalPresent += 1;
  else if (todayStatus === "Late") totalLate += 1;
  else if (todayStatus === "Half-Day") totalHalfDay += 1;
  else if (todayStatus === "Absent") totalAbsent += 1;

  const unpaidLeaveDays = leaveRequests
    .filter(
      (lr) => lr.staffId === staff.id && lr.status === "Approved (Cut Salary)"
    )
    .reduce((sum, lr) => sum + lr.days, 0);

  const dailyRate = staff.monthlySalary / 30;
  const halfDayRate = dailyRate / 2;

  const absentMultiplier = rules.absentDayCut === "1_5_days" ? 1.5 : 1;
  const absentCutDays = totalAbsent * absentMultiplier;
  const absentCutAmount = Math.round(absentCutDays * dailyRate);

  const halfDayCutDays = totalHalfDay * 0.5;
  const halfDayCutAmount = Math.round(halfDayCutDays * dailyRate);

  const lateThreshold = rules.lateComingRule === "2_lates" ? 2 : 3;
  const lateHalfDayCount = Math.floor(totalLate / lateThreshold);
  const lateCutDays = lateHalfDayCount * 0.5;
  const lateCutAmount = Math.round(lateCutDays * dailyRate);

  const unpaidLeaveCutDays = unpaidLeaveDays;
  const unpaidLeaveCutAmount = Math.round(unpaidLeaveCutDays * dailyRate);

  const totalCutDays =
    absentCutDays + halfDayCutDays + lateCutDays + unpaidLeaveCutDays;
  const totalDeduction =
    absentCutAmount +
    halfDayCutAmount +
    lateCutAmount +
    unpaidLeaveCutAmount;

  const netPayable = Math.max(0, staff.monthlySalary - totalDeduction);

  const formulaParts: string[] = [
    `Base ${formatINR(staff.monthlySalary)} ÷ 30 days = ${formatINR(dailyRate)}/day`,
  ];
  if (totalAbsent > 0) {
    formulaParts.push(
      `${totalAbsent} Absent (${absentMultiplier}×) = -${formatINR(absentCutAmount)}`
    );
  }
  if (totalHalfDay > 0) {
    formulaParts.push(`${totalHalfDay} Half-Day = -${formatINR(halfDayCutAmount)}`);
  }
  if (lateHalfDayCount > 0) {
    formulaParts.push(
      `${totalLate} Lates (${lateHalfDayCount} half-day cut) = -${formatINR(lateCutAmount)}`
    );
  }
  if (unpaidLeaveDays > 0) {
    formulaParts.push(
      `${unpaidLeaveDays} Unpaid Leave = -${formatINR(unpaidLeaveCutAmount)}`
    );
  }
  if (totalDeduction === 0) {
    formulaParts.push("No salary cut this month");
  }

  return {
    staffId: staff.id,
    staffName: staff.name,
    role: staff.role,
    baseSalary: staff.monthlySalary,
    dailyRate,
    halfDayRate,
    todayStatus,
    totalPresent,
    totalLate,
    totalHalfDay,
    totalAbsent,
    unpaidLeaveDays,
    absentMultiplier,
    absentCutDays,
    absentCutAmount,
    halfDayCutDays,
    halfDayCutAmount,
    lateThreshold,
    lateHalfDayCount,
    lateCutDays,
    lateCutAmount,
    unpaidLeaveCutDays,
    unpaidLeaveCutAmount,
    totalCutDays,
    totalDeduction,
    netPayable,
    formulaHeadline: formulaParts.join(" | "),
  };
}

export function calculateAllStaffSalaries(
  staff: StaffMember[],
  rules: SalaryRules,
  leaveRequests: LeaveRequest[]
): Record<string, SalaryBreakdown> {
  const map: Record<string, SalaryBreakdown> = {};
  for (const member of staff) {
    map[member.id] = calculateStaffSalary(member, rules, leaveRequests);
  }
  return map;
}

export function calculatePendingFeesSummary(students: Student[]) {
  let totalPending = 0;
  let overdueAmount = 0;
  let overdueCount = 0;
  let partialAmount = 0;
  let partialCount = 0;
  let paidCount = 0;

  for (const s of students) {
    const balance = Math.max(0, s.totalFee - s.paidFee);
    if (balance === 0) {
      paidCount += 1;
    } else if (s.paidFee === 0) {
      overdueCount += 1;
      overdueAmount += balance;
      totalPending += balance;
    } else {
      partialCount += 1;
      partialAmount += balance;
      totalPending += balance;
    }
  }

  return {
    totalPending,
    overdueAmount,
    overdueCount,
    partialAmount,
    partialCount,
    paidCount,
  };
}

export interface SubstituteSuggestion {
  staff: StaffMember;
  sameDepartment: boolean;
  freeForPeriodIds: string[];
  currentMonthCuts: number;
}

export function getSuggestedSubstitutes(
  absentTeacher: StaffMember,
  allStaff: StaffMember[],
  rules: SalaryRules,
  leaveRequests: LeaveRequest[]
): SubstituteSuggestion[] {
  const absentPeriodSubjects = new Set(
    absentTeacher.todayPeriods.map((p) => p.subject.toLowerCase())
  );

  const candidates = allStaff
    .filter(
      (s) =>
        s.id !== absentTeacher.id &&
        deriveTodayStatus(s, rules) !== "Absent" &&
        s.department !== "Administration"
    )
    .map((candidate) => {
      // Deterministic timetable availability based on period index & teacher id
      const freeForPeriodIds = absentTeacher.todayPeriods
        .filter((period, idx) => {
          // Keep 2-3 clearly free teachers per period
          const hash =
            candidate.name.length +
            period.id.length +
            idx +
            candidate.id.charCodeAt(candidate.id.length - 1);
          return hash % 3 !== 0;
        })
        .map((p) => p.id);

      const sameDepartment =
        candidate.department === absentTeacher.department ||
        absentPeriodSubjects.has(candidate.subject.toLowerCase());

      const breakdown = calculateStaffSalary(candidate, rules, leaveRequests);

      return {
        staff: candidate,
        sameDepartment,
        freeForPeriodIds:
          freeForPeriodIds.length > 0
            ? freeForPeriodIds
            : absentTeacher.todayPeriods.length > 0
            ? [absentTeacher.todayPeriods[0].id]
            : [],
        currentMonthCuts: breakdown.totalDeduction,
      };
    });

  // Sort: same department first, then those free for more periods, then fewer salary cuts (more regular)
  candidates.sort((a, b) => {
    if (a.sameDepartment !== b.sameDepartment) {
      return a.sameDepartment ? -1 : 1;
    }
    if (b.freeForPeriodIds.length !== a.freeForPeriodIds.length) {
      return b.freeForPeriodIds.length - a.freeForPeriodIds.length;
    }
    return a.currentMonthCuts - b.currentMonthCuts;
  });

  return candidates.slice(0, 4);
}
