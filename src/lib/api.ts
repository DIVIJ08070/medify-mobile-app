/** Typed client for the Medify backend (medify-service). */

/** Hospital API. Set EXPO_PUBLIC_API_URL in .env to point at a local backend while developing. */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || "https://hridyam-backend.onrender.com").replace(/\/$/, "");

export type Doctor = {
  id: string;
  name: string;
  phone_number?: string;
  email?: string;
  degree?: string;
  specialization?: string;
  experience?: number;
  gender?: string;
};

export type Slot = {
  id: string;
  doctor_id: number;
  slot_date: string; // yyyy-MM-dd
  start_time: string; // HH:mm:ss
  end_time: string;
  capacity: number;
  booked_count?: number;
  available: boolean;
};

export type Patient = {
  id: string;
  name: string;
  address?: string | null;
  age?: number | null;
  height?: number | null;
  weight?: number | null;
  dob?: string | null; // yyyy-MM-dd
  phone?: string | null;
};

export type AppointmentStatus = "PENDING" | "CONFIRMED" | "REACHED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

export type Appointment = {
  id: string;
  status: AppointmentStatus;
  slot: Slot;
  patient?: Patient;
  doctor?: Doctor;
  reason?: string | null;
  notes?: string | null;
  price?: number;
  currency?: string;
};

export type Page<T> = { content: T[]; totalElements: number; totalPages: number; number: number };

export type LoginResponse = { email: string; name: string; roles: string[]; jwt: string; new_user: boolean };
export type Me = {
  name: string;
  email: string;
  external_id: string;
  incomplete: boolean;
  roles?: string[];
  /** Set when this account's e-mail belongs to a doctor. */
  doctor_id?: string | null;
};

/* ---------- staff ---------- */

export type DoctorRef = { id: string; name: string };

export type StaffAppointment = {
  id: string;
  status: AppointmentStatus;
  walk_in: boolean;
  slot_date: string;
  start_time?: string;
  end_time?: string;
  patient: { id: string; name: string; phone?: string; age?: number };
  contact_phone?: string;
  reason?: string;
  price?: number;
  queue_position?: number;
  checked_in_at?: string;
  booked_at?: string;
};

export type DayView = { date: string; doctor: DoctorRef; doctors: DoctorRef[]; appointments: StaffAppointment[] };

export type ScheduleSlot = {
  id: string;
  slot_date: string;
  start_time: string;
  end_time: string;
  capacity: number;
  booked_count: number;
  open: boolean;
};

export type StaffMember = { email: string; name: string; roles: string[]; invited: boolean };

export type DoctorInput = {
  name: string;
  email?: string;
  phone_number?: string;
  degree?: string;
  specialization?: string;
  experience?: number | null;
  gender?: string;
};

export type QueueEntry = {
  appointmentExternalId: string;
  position: number;
  checkedInAt?: string;
  doctorExternalId: string;
};

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** The signed-in session's token, kept in memory; the auth provider saves it to secure storage. */
let current: string | null = null;
export const session = {
  get: () => current,
  set: (t: string | null) => {
    current = t;
  },
};

/** Listeners for session-level events so the auth provider can react (log out / finish profile). */
type SessionEvent = "unauthorized" | "profile-required";
const listeners = new Set<(e: SessionEvent) => void>();
export function onSessionEvent(fn: (e: SessionEvent) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

const friendly: Record<number, string> = {
  0: "Can't reach the hospital server. Check your internet connection and try again.",
  403: "You don't have permission to do that.",
  404: "We couldn't find what you were looking for.",
  409: "That was just taken or already done. Please refresh and try again.",
  500: "Something went wrong on our side. Please try again in a moment.",
};

type Options = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  auth?: boolean;
  signal?: AbortSignal;
};

export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json", ...opts.headers };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  // The token this request is sent with (decides below whether a 401 means "session expired").
  const token = session.get();
  if (opts.auth !== false && token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: opts.method || "GET",
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: opts.signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError(friendly[0], 0);
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const obj = (data && typeof data === "object" ? data : {}) as { message?: string; error?: string };
    if (res.status === 401) {
      if (token) listeners.forEach((l) => l("unauthorized"));
      throw new ApiError("Your session has ended. Please sign in again.", 401);
    }
    if (res.status === 417 || obj.error === "phone_number_required") {
      listeners.forEach((l) => l("profile-required"));
      throw new ApiError("Please complete your profile to continue.", 417, "phone_number_required");
    }
    const generic = res.status >= 500 ? friendly[500] : friendly[res.status];
    const message = obj.message && obj.message !== "An unexpected error occurred" ? obj.message : generic || "Request failed.";
    throw new ApiError(message, res.status, obj.error);
  }
  return data as T;
}

/* ---------- endpoints ---------- */

export const endpoints = {
  googleLogin: (googleIdToken: string) =>
    api<LoginResponse>("/v1/auth", { method: "POST", body: { google_id: googleIdToken }, auth: false }),
  devLogin: (email: string, name: string) =>
    api<LoginResponse>("/v1/auth/dev-login", { method: "POST", body: { email, name }, auth: false }),
  me: () => api<Me>("/v1/auth/me"),
  completeProfile: (dob: string, phone: string) => api("/v1/auth/create", { method: "POST", body: { dob, phone } }),

  doctors: () => api<{ doctors: Doctor[] }>("/v1/doctors", { auth: false }).then((r) => r.doctors ?? []),
  slots: (doctorId: string) =>
    api<{ slots: Slot[] }>(`/v1/doctors/slots?doctorId=${encodeURIComponent(doctorId)}`, { auth: false }).then(
      (r) => r.slots ?? [],
    ),

  patients: () => api<{ patients: Patient[] }>("/v1/patients").then((r) => r.patients ?? []),
  createPatient: (p: PatientInput) => api<Patient>("/v1/patients", { method: "POST", body: p }),
  updatePatient: (id: string, p: PatientInput) => api(`/v1/patients/${id}`, { method: "PUT", body: p }),
  deletePatient: (id: string) => api(`/v1/patients/${id}`, { method: "DELETE" }),

  book: (body: { doctor_id: string; slot_id: string; patient_id: string; reason?: string }, idempotencyKey: string) =>
    api<Appointment>("/v1/appointments", { method: "POST", body, headers: { "X-Idempotency-Key": idempotencyKey } }),
  myAppointments: () =>
    api<Page<Appointment>>("/v1/appointments/all?page=0&size=100&sort=id,desc").then((r) => r.content ?? []),
  cancel: (id: string) => api(`/v1/appointments/${id}/cancel`, { method: "PUT" }),
  queue: (doctorId: string) => `${API_URL}/v1/appointments/queue/doctor/${doctorId}/subscribe`,

  staff: {
    day: (date: string, doctorId?: string) =>
      api<DayView>(`/v1/staff/day?date=${date}${doctorId ? `&doctorId=${doctorId}` : ""}`),
    setStatus: (id: string, status: AppointmentStatus) =>
      api(`/v1/staff/appointments/${id}/status?status=${status}`, { method: "PUT" }),
    walkIn: (body: { doctor_id: string; name: string; phone?: string; age?: number; reason?: string; check_in: boolean }) =>
      api<StaffAppointment>("/v1/staff/walk-in", { method: "POST", body }),
    move: (doctorId: string, appointmentId: string, direction: "up" | "down" | "top") =>
      api(`/v1/staff/queue/${doctorId}/move`, { method: "POST", body: { appointment_id: appointmentId, direction } }),
    schedule: (doctorId: string | undefined, from: string, days = 14) =>
      api<{ doctor: DoctorRef; slots: ScheduleSlot[] }>(
        `/v1/staff/schedule?from=${from}&days=${days}${doctorId ? `&doctorId=${doctorId}` : ""}`,
      ),
    updateSlot: (id: string, patch: { open?: boolean; capacity?: number }) =>
      api<ScheduleSlot>(`/v1/staff/slots/${id}`, { method: "PUT", body: patch }),
    setDay: (doctorId: string, date: string, open: boolean) =>
      api<{ slots_changed: number; bookings_on_day: number }>("/v1/staff/schedule/day", {
        method: "PUT",
        body: { doctor_id: doctorId, date, open },
      }),
    members: () => api<StaffMember[]>("/v1/staff/members"),
    grant: (email: string, role: "receptionist" | "admin") =>
      api("/v1/staff/members", { method: "POST", body: { email, role } }),
    revoke: (email: string, role: "receptionist" | "admin") =>
      api(`/v1/staff/members?email=${encodeURIComponent(email)}&role=${role}`, { method: "DELETE" }),
    doctors: () => api<{ doctors: Doctor[] }>("/v1/doctors").then((r) => r.doctors ?? []),
    addDoctor: (d: DoctorInput) => api("/v1/doctors", { method: "POST", body: d }),
    updateDoctor: (id: string, d: DoctorInput) => api(`/v1/doctors/${id}`, { method: "PUT", body: d }),
  },
};

export type PatientInput = {
  name: string;
  age?: number | null;
  address?: string | null;
  dob?: string | null; // dd-MM-yyyy
  phone_number?: string | null;
  height?: number | null;
  weight?: number | null;
};
