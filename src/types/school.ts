export type UserRole = "principal" | "teacher";

export type PrincipalPage =
  | "today"
  | "attendance"
  | "salary"
  | "students"
  | "more";

export type TeacherPage = "my-salary" | "apply-leave" | "my-class";

export type StaffStatus = "Present" | "Late" | "Half-Day" | "Absent";

export type AbsentCutRule = "1_day" | "1_5_days";
export type LateCutRule = "3_lates" | "2_lates";

export interface SalaryRules {
  absentDayCut: AbsentCutRule;
  lateComingRule: LateCutRule;
  lateAfterTime: string; // 24h "HH:MM", e.g., "08:10"
}

export interface UncoveredPeriod {
  id: string;
  periodLabel: string;
  timeRange: string;
  className: string;
  subject: string;
  assignedSubstituteId: string | null;
}

export interface PriorMonthCounts {
  present: number;
  late: number;
  halfDay: number;
  absent: number;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  subject: string;
  department: string;
  monthlySalary: number;
  todayCheckIn: string | null; // "HH:MM" or null
  todayOverride: StaffStatus | null;
  priorMonthCounts: PriorMonthCounts;
  todayPeriods: UncoveredPeriod[];
  recentLateDates: string[];
}

export interface SalaryBreakdown {
  staffId: string;
  staffName: string;
  role: string;
  baseSalary: number;
  dailyRate: number;
  halfDayRate: number;
  todayStatus: StaffStatus;
  totalPresent: number;
  totalLate: number;
  totalHalfDay: number;
  totalAbsent: number;
  unpaidLeaveDays: number;
  absentMultiplier: number;
  absentCutDays: number;
  absentCutAmount: number;
  halfDayCutDays: number;
  halfDayCutAmount: number;
  lateThreshold: number;
  lateHalfDayCount: number;
  lateCutDays: number;
  lateCutAmount: number;
  unpaidLeaveCutDays: number;
  unpaidLeaveCutAmount: number;
  totalCutDays: number;
  totalDeduction: number;
  netPayable: number;
  formulaHeadline: string;
}

export type LeaveStatus =
  | "Pending"
  | "Approved (Paid)"
  | "Approved (Cut Salary)"
  | "Rejected";

export interface LeaveRequest {
  id: string;
  staffId: string;
  staffName: string;
  staffRole: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  days: number;
  reason: string;
  appliedOn: string;
  status: LeaveStatus;
  decidedBy?: string;
}

export type ClassName = "Class 10-A" | "Class 9-B" | "Class 12-Science";

export type StudentAttendanceStatus = "Present" | "Absent";

export type PaymentMode = "Cash" | "UPI" | "Cheque";

export interface Student {
  id: string;
  rollNo: string;
  name: string;
  className: ClassName;
  parentName: string;
  parentPhone: string;
  todayStatus: StudentAttendanceStatus;
  totalFee: number;
  paidFee: number;
  lastPaymentMode?: PaymentMode;
  lastPaymentDate?: string;
}

export interface FeeReceipt {
  receiptNo: string;
  studentId: string;
  studentName: string;
  className: ClassName;
  rollNo: string;
  parentName: string;
  amountPaid: number;
  totalFee: number;
  remainingBalance: number;
  mode: PaymentMode;
  referenceNote?: string;
  dateLabel: string;
  timeLabel: string;
}

export type ChangeCategory =
  | "Attendance"
  | "Salary Rules"
  | "Leave"
  | "Fees"
  | "Class Attendance"
  | "School Profile"
  | "Substitute";

export interface ChangeLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: "Principal" | "Office Clerk" | "Teacher";
  summary: string;
  category: ChangeCategory;
}

export interface SchoolData {
  schoolName: string;
  principalName: string;
  salaryRules: SalaryRules;
  staff: StaffMember[];
  leaveRequests: LeaveRequest[];
  students: Student[];
  changeHistory: ChangeLogEntry[];
  dismissedGuideBanner: boolean;
}

export interface ToastMessage {
  id: string;
  text: string;
  canUndo: boolean;
  undoSnapshot?: SchoolData;
}

export interface RoadmapFeature {
  id: string;
  title: string;
  shortDescription: string;
  iconKey:
    | "fingerprint"
    | "whatsapp"
    | "upi"
    | "reportcard"
    | "mobile"
    | "bus"
    | "compliance"
    | "branches";
  bullets: [string, string, string];
}
