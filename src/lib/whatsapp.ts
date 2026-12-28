import { formatINR } from "@/lib/format";
import { Student } from "@/types/school";

interface FeeReminderMessageInput {
  schoolName: string;
  student: Pick<
    Student,
    "name" | "className" | "rollNo" | "parentName" | "totalFee" | "paidFee"
  >;
  monthLabel: string;
}

/** Single source of truth for the preview and the backend message text. */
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
