/**
 * Deterministic Indian Rupee formatter (e.g. 118000 -> "₹1,18,000", -1500 -> "-₹1,500")
 * Avoids SSR/client locale mismatches.
 */
export function formatINR(amount: number): string {
  const rounded = Math.round(Math.abs(amount));
  const str = rounded.toString();
  let formatted: string;
  if (str.length <= 3) {
    formatted = str;
  } else {
    const lastThree = str.slice(-3);
    const otherNumbers = str.slice(0, -3);
    formatted =
      otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThree;
  }
  return amount < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

export function formatTime12h(time24: string | null): string {
  if (!time24) return "—";
  const [hStr, mStr] = time24.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split("-").map(Number);
  if (parts.length !== 3) return isoDate;
  const [, month, day] = parts;
  return `${day} ${SHORT_MONTHS[month - 1] ?? ""}`;
}

export function formatDateRange(startDate: string, endDate: string): string {
  const startParts = startDate.split("-").map(Number);
  const endParts = endDate.split("-").map(Number);
  if (startParts.length !== 3 || endParts.length !== 3) {
    return `${startDate} – ${endDate}`;
  }
  if (startDate === endDate) {
    return `${startParts[2]} ${SHORT_MONTHS[startParts[1] - 1]} ${startParts[0]}`;
  }
  if (startParts[1] === endParts[1] && startParts[0] === endParts[0]) {
    return `${startParts[2]}–${endParts[2]} ${SHORT_MONTHS[startParts[1] - 1]} ${startParts[0]}`;
  }
  return `${startParts[2]} ${SHORT_MONTHS[startParts[1] - 1]} – ${endParts[2]} ${SHORT_MONTHS[endParts[1] - 1]} ${endParts[0]}`;
}

export function calculateInclusiveDays(startDate: string, endDate: string): number {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diffMs = end.getTime() - start.getTime();
  if (diffMs < 0) return 1;
  return Math.round(diffMs / (1000 * 60 * 60 * 24)) + 1;
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function twoDigitsToWords(n: number): string {
  if (n === 0) return "";
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const one = n % 10;
  return one ? `${TENS[ten]}-${ONES[one]}` : TENS[ten];
}

export function numberToIndianWords(amount: number): string {
  const n = Math.round(Math.max(0, amount));
  if (n === 0) return "Rupees Zero Only";

  const parts: string[] = [];
  const crores = Math.floor(n / 10000000);
  const lakhs = Math.floor((n % 10000000) / 100000);
  const thousands = Math.floor((n % 100000) / 1000);
  const hundreds = Math.floor((n % 1000) / 100);
  const remainder = n % 100;

  if (crores > 0) parts.push(`${twoDigitsToWords(crores)} Crore`);
  if (lakhs > 0) parts.push(`${twoDigitsToWords(lakhs)} Lakh`);
  if (thousands > 0) parts.push(`${twoDigitsToWords(thousands)} Thousand`);
  if (hundreds > 0) parts.push(`${ONES[hundreds]} Hundred`);
  if (remainder > 0) parts.push(twoDigitsToWords(remainder));

  return `Rupees ${parts.join(" ")} Only`;
}

export function getNowTimeLabel(): string {
  const now = new Date();
  const h = now.getHours();
  const m = now.getMinutes();
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `Today, ${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

export const DEMO_TODAY_LABEL = "Saturday, 26 December 2026";
export const DEMO_MONTH_LABEL = "December 2026";
