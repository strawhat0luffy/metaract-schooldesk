export const MAX_STUDENTS_PER_REQUEST = 25;

export function formatINR(amount) {
  const value = Math.round(Number(amount) || 0);
  return `₹${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(value)}`;
}

/**
 * Builds the WhatsApp text on the server so the message cannot be tampered
 * with between the preview and the actual send. Keep this wording in sync with
 * src/lib/whatsapp.ts on the frontend (which renders the preview).
 */
export function buildFeeReminderMessage({ schoolName, student, monthLabel }) {
  const balance = Math.max(0, Number(student.totalFee) - Number(student.paidFee));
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

/** Destination is configured only on the server (wrangler secret). */
export function normalizeDestinationNumber(raw) {
  if (typeof raw !== "string") return null;
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}

function cleanText(value, maxLength) {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/\s+/g, " ").trim();
  if (!cleaned || cleaned.length > maxLength) return null;
  return cleaned;
}

function isValidFee(value) {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 10_000_000
  );
}

export function validateReminderRequest(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { error: "Request body must be a JSON object." };
  }

  const schoolName = cleanText(payload.schoolName, 120);
  const monthLabel = cleanText(payload.monthLabel, 40);
  if (!schoolName) {
    return { error: "schoolName is required (max 120 characters)." };
  }
  if (!monthLabel) {
    return { error: "monthLabel is required (max 40 characters)." };
  }

  if (!Array.isArray(payload.students) || payload.students.length === 0) {
    return { error: "At least one student is required." };
  }
  if (payload.students.length > MAX_STUDENTS_PER_REQUEST) {
    return {
      error: `At most ${MAX_STUDENTS_PER_REQUEST} students can be sent in one request.`,
    };
  }

  const seenIds = new Set();
  const students = [];

  for (const raw of payload.students) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { error: "Each student must be an object." };
    }

    const id = cleanText(raw.id, 64);
    const name = cleanText(raw.name, 80);
    const className = cleanText(raw.className, 20);
    const rollNo = cleanText(raw.rollNo, 20);
    const parentName = cleanText(raw.parentName, 80);

    if (!id || !name || !className || !rollNo || !parentName) {
      return {
        error:
          "Each student needs id, name, className, rollNo and parentName.",
      };
    }
    if (seenIds.has(id)) {
      return { error: `Duplicate student id: ${id}` };
    }
    seenIds.add(id);

    if (!isValidFee(raw.totalFee) || !isValidFee(raw.paidFee)) {
      return { error: "Each student needs valid totalFee and paidFee amounts." };
    }
    if (raw.totalFee - raw.paidFee <= 0) {
      return {
        error: "Reminders can only be sent for students with a pending balance.",
      };
    }

    students.push({
      id,
      name,
      className,
      rollNo,
      parentName,
      totalFee: raw.totalFee,
      paidFee: raw.paidFee,
    });
  }

  return { value: { schoolName, monthLabel, students } };
}
