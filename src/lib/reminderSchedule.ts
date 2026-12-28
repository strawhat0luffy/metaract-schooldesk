export type AutoReminderFrequency = "Daily" | "Weekly" | "Monthly";

export interface AutoReminderSchedule {
  frequency: AutoReminderFrequency;
  /** 0 = Sunday … 6 = Saturday (used when frequency is Weekly). */
  weekday: number;
  /** 1–28 (used when frequency is Monthly). */
  dayOfMonth: number;
  /** 24-hour time in HH:MM. */
  time: string;
}

/**
 * Preview-only plan. Nothing reads this key to schedule background sends.
 */
export const AUTO_REMINDER_STORAGE_KEY =
  "metaract-schooldesk.auto-reminder-plan.v1";

export const WEEKDAY_OPTIONS = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 0, label: "Sunday" },
] as const;

export const MONTH_DAY_OPTIONS = Array.from({ length: 28 }, (_, index) => index + 1);

export const DEFAULT_AUTO_REMINDER_SCHEDULE: AutoReminderSchedule = {
  frequency: "Weekly",
  weekday: 1,
  dayOfMonth: 1,
  time: "09:00",
};

function isFrequency(value: unknown): value is AutoReminderFrequency {
  return value === "Daily" || value === "Weekly" || value === "Monthly";
}

function normalizeTime(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{2}:\d{2}$/.test(value)) return null;
  const [hours, minutes] = value.split(":").map(Number);
  if (hours > 23 || minutes > 59) return null;
  return value;
}

export function sanitizeAutoReminderSchedule(
  value: unknown
): AutoReminderSchedule | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<AutoReminderSchedule>;
  if (!isFrequency(candidate.frequency)) return null;
  const time = normalizeTime(candidate.time);
  if (!time) return null;
  const weekday =
    typeof candidate.weekday === "number" &&
    Number.isInteger(candidate.weekday) &&
    candidate.weekday >= 0 &&
    candidate.weekday <= 6
      ? candidate.weekday
      : DEFAULT_AUTO_REMINDER_SCHEDULE.weekday;
  const dayOfMonth =
    typeof candidate.dayOfMonth === "number" &&
    Number.isInteger(candidate.dayOfMonth) &&
    candidate.dayOfMonth >= 1 &&
    candidate.dayOfMonth <= 28
      ? candidate.dayOfMonth
      : DEFAULT_AUTO_REMINDER_SCHEDULE.dayOfMonth;

  return { frequency: candidate.frequency, weekday, dayOfMonth, time };
}

export function loadAutoReminderSchedule(): AutoReminderSchedule | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTO_REMINDER_STORAGE_KEY);
    if (!raw) return null;
    return sanitizeAutoReminderSchedule(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveAutoReminderSchedule(
  schedule: AutoReminderSchedule
): AutoReminderSchedule {
  const clean = sanitizeAutoReminderSchedule(schedule) ?? DEFAULT_AUTO_REMINDER_SCHEDULE;
  try {
    window.localStorage.setItem(AUTO_REMINDER_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Storage can be unavailable in private browsing; keep the in-memory plan.
  }
  return clean;
}

export function clearAutoReminderSchedule(): void {
  try {
    window.localStorage.removeItem(AUTO_REMINDER_STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }
}

export function formatScheduleTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${period}`;
}

export function describeAutoReminderSchedule(
  schedule: AutoReminderSchedule
): string {
  const time = formatScheduleTime(schedule.time);
  if (schedule.frequency === "Daily") {
    return `Every day at ${time}`;
  }
  if (schedule.frequency === "Weekly") {
    const label =
      WEEKDAY_OPTIONS.find((option) => option.value === schedule.weekday)?.label ??
      "Monday";
    return `Every ${label} at ${time}`;
  }
  return `On day ${schedule.dayOfMonth} of every month at ${time}`;
}
