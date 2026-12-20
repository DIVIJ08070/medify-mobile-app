import type { AppointmentStatus } from "@/lib/api";
import { colors } from "@/lib/theme";
import { Chip } from "./ui";

type Look = { label: string; bg: string; fg: string };

/** Wording for patients. */
export const patientStatus: Record<AppointmentStatus, Look> = {
  PENDING: { label: "Booked", bg: colors.sand, fg: colors.inkSoft },
  CONFIRMED: { label: "Confirmed", bg: colors.leaf50, fg: colors.leaf700 },
  REACHED: { label: "Checked in", bg: colors.saffron100, fg: colors.saffron700 },
  COMPLETED: { label: "Completed", bg: colors.sand, fg: colors.inkSoft },
  CANCELLED: { label: "Cancelled", bg: colors.crimson50, fg: colors.crimson700 },
  NO_SHOW: { label: "Missed", bg: colors.crimson50, fg: colors.crimson700 },
};

/** Wording for the front desk and the doctor (same as the website's staff area). */
export const staffStatus: Record<AppointmentStatus, Look> = {
  PENDING: { label: "Booked", bg: colors.sand, fg: colors.inkSoft },
  CONFIRMED: { label: "Booked", bg: colors.sand, fg: colors.inkSoft },
  REACHED: { label: "Waiting", bg: colors.saffron100, fg: colors.saffron700 },
  COMPLETED: { label: "Done", bg: colors.leaf50, fg: colors.leaf700 },
  CANCELLED: { label: "Cancelled", bg: colors.crimson50, fg: colors.crimson700 },
  NO_SHOW: { label: "Didn’t come", bg: colors.crimson50, fg: colors.crimson700 },
};

export function StatusChip({ status, staff }: { status: AppointmentStatus; staff?: boolean }) {
  const l = (staff ? staffStatus : patientStatus)[status];
  return <Chip label={l.label} bg={l.bg} fg={l.fg} />;
}
