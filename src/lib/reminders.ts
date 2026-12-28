import { Student } from "@/types/school";

export interface FeeReminderStudentPayload {
  id: string;
  name: string;
  className: string;
  rollNo: string;
  parentName: string;
  totalFee: number;
  paidFee: number;
}

export interface FeeReminderRequest {
  schoolName: string;
  monthLabel: string;
  students: FeeReminderStudentPayload[];
}

export interface FeeReminderStudentResult {
  studentId: string;
  ok: boolean;
  error?: string;
}

export interface FeeReminderSendResult {
  ok: boolean;
  sent: number;
  failed: number;
  total: number;
  error?: string;
  results?: FeeReminderStudentResult[];
}

export class ReminderApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReminderApiError";
  }
}

/** Base URL of the reminder Worker, e.g. https://reminders.example. */
export function getReminderApiUrl(): string {
  return (process.env.NEXT_PUBLIC_REMINDER_API_URL ?? "").trim().replace(/\/+$/, "");
}

export function toReminderStudentPayload(
  student: Student
): FeeReminderStudentPayload {
  return {
    id: student.id,
    name: student.name,
    className: student.className,
    rollNo: student.rollNo,
    parentName: student.parentName,
    totalFee: student.totalFee,
    paidFee: student.paidFee,
  };
}

/**
 * Asks the reminder Worker to deliver one WhatsApp message per student.
 * The demo number and provider credentials live only on the server.
 */
export async function sendFeeReminders(
  request: FeeReminderRequest
): Promise<FeeReminderSendResult> {
  const apiUrl = getReminderApiUrl();
  if (!apiUrl) {
    throw new ReminderApiError(
      "The reminder service is not connected yet. Please try again once the demo backend is configured."
    );
  }

  let response: Response;
  try {
    response = await fetch(`${apiUrl}/api/reminders/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
  } catch {
    throw new ReminderApiError(
      "Could not reach the reminder service. Check the internet connection and try again."
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ReminderApiError(
      "The reminder service returned an unexpected response. Please try again."
    );
  }

  if (
    payload &&
    typeof payload === "object" &&
    typeof (payload as { ok?: unknown }).ok === "boolean" &&
    typeof (payload as { sent?: unknown }).sent === "number" &&
    typeof (payload as { failed?: unknown }).failed === "number" &&
    typeof (payload as { total?: unknown }).total === "number"
  ) {
    return payload as FeeReminderSendResult;
  }

  const message =
    payload &&
    typeof payload === "object" &&
    typeof (payload as { error?: unknown }).error === "string"
      ? (payload as { error: string }).error
      : "The reminder service could not send the message. Please try again.";
  throw new ReminderApiError(message);
}
