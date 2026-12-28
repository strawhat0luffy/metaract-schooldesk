import { formatINR } from "@/lib/format";
import { Student } from "@/types/school";

export const DEMO_WHATSAPP_STORAGE_KEY =
  "metaract-schooldesk.demo-whatsapp-number.v1";

/**
 * Normalizes a phone number for wa.me. A bare 10-digit Indian mobile number
 * gets the +91 country code; numbers with a country code are kept as entered.
 */
export function normalizeWhatsAppNumber(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;

  let normalized = digits;
  if (normalized.length === 10) {
    normalized = `91${normalized}`;
  } else if (normalized.length === 11 && normalized.startsWith("0")) {
    normalized = `91${normalized.slice(1)}`;
  }

  if (normalized.startsWith("0")) return null;
  if (normalized.length < 10 || normalized.length > 15) return null;
  return normalized;
}

export function formatWhatsAppNumberForDisplay(digits: string): string {
  if (/^91\d{10}$/.test(digits)) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return `+${digits}`;
}

/** Stored demo number wins so the user can change it from the reminder modal. */
export function loadInitialDemoWhatsAppNumber(): string {
  if (typeof window === "undefined") return "";
  try {
    const stored = window.localStorage.getItem(DEMO_WHATSAPP_STORAGE_KEY);
    const storedDigits = stored ? normalizeWhatsAppNumber(stored) : null;
    if (storedDigits) return storedDigits;
  } catch {
    // localStorage can be unavailable in private browsing; fall through.
  }

  const fromEnv = process.env.NEXT_PUBLIC_DEMO_WHATSAPP_NUMBER;
  return fromEnv ? normalizeWhatsAppNumber(fromEnv) ?? "" : "";
}

export function saveDemoWhatsAppNumber(digits: string): void {
  try {
    window.localStorage.setItem(DEMO_WHATSAPP_STORAGE_KEY, digits);
  } catch {
    // The reminder still works for this session if storage is unavailable.
  }
}

interface FeeReminderMessageInput {
  schoolName: string;
  student: Pick<
    Student,
    "name" | "className" | "rollNo" | "parentName" | "totalFee" | "paidFee"
  >;
  monthLabel: string;
}

/** Single source of truth for both the preview and the wa.me message. */
export function buildFeeReminderMessage({
  schoolName,
  student,
  monthLabel,
}: FeeReminderMessageInput): string {
  const balance = Math.max(0, student.totalFee - student.paidFee);
  return [
    `Namaste ${student.parentName},`,
    "",
    `Gentle reminder from *${schoolName}* regarding the pending ${monthLabel} school fee for *${student.name}* (${student.className}, Roll No. ${student.rollNo}).`,
    "",
    `Total Fee: ${formatINR(student.totalFee)}`,
    `Paid: ${formatINR(student.paidFee)}`,
    `Balance Due: *${formatINR(balance)}*`,
    "",
    "Kindly deposit the balance at the school accounts office between 8:30 AM and 1:30 PM. Thank you.",
  ].join("\n");
}

export function buildWhatsAppUrl(digits: string, message: string): string {
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** Anchor click inside the button's click handler avoids pop-up blockers. */
export function openWhatsApp(url: string): void {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  link.remove();
}
