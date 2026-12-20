/** Hospital facts, the same as the website's (frontend/src/lib/site.ts). Empty fields stay hidden. */
/** A bundled image: require("…jpg") resolves to an asset id. */
type Asset = number;

export const site = {
  name: "Hridyam Health Care Hospital",
  shortName: "Hridyam",
  nameGujarati: "હૃદયમ્",
  tagline: "Care that comes from the heart",
  address: { line1: "Vivanta Building", city: "Navsari", state: "Gujarat" },
  mapsQuery: "Hridyam Health Care Hospital, Vivanta, Navsari, Gujarat",
  phone: "" as string,
  emergencyPhone: "" as string,
  website: "https://hridyam-hospital.vercel.app",
  fee: 100,
  opd: {
    days: "Monday – Saturday",
    sessions: [
      { label: "Morning", start: "11:00", end: "14:00" },
      { label: "Evening", start: "18:00", end: "20:00" },
    ],
    closed: "Sunday closed",
  },
  leadDoctor: { name: "Dr. Dharmesh Patel", qualification: "M.D. Medicine", specialty: "General Medicine" },
} as const;

export const fullAddress = `${site.address.line1}, ${site.address.city}, ${site.address.state}`;
export const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(site.mapsQuery)}`;

export const photos = {
  building: require("@/assets/images/hospital/building-exterior.jpg"),
  entrance: require("@/assets/images/hospital/hospital-entrance.jpg"),
  reception: require("@/assets/images/hospital/reception-desk.jpg"),
  lounge: require("@/assets/images/hospital/waiting-lounge.jpg"),
  cabin: require("@/assets/images/hospital/doctor-cabin-entrance.jpg"),
  nameplate: require("@/assets/images/hospital/doctor-nameplate.jpg"),
  nursing: require("@/assets/images/hospital/nursing-station.jpg"),
} satisfies Record<string, Asset>;

export type Service = {
  slug: string;
  title: string;
  short: string;
  body: string;
  image: Asset;
  points: string[];
};

export const services: Service[] = [
  {
    slug: "opd",
    title: "OPD Consultation",
    short: "Unhurried consultations with an M.D. physician, morning and evening.",
    body: "Our outpatient department is led by Dr. Dharmesh Patel (M.D. Medicine). Book a time in the app, skip the long wait at the counter, and come in for a consultation that covers your history, examination and a clear plan.",
    image: require("@/assets/images/hospital/doctor-cabin-entrance.jpg"),
    points: ["Book a time in the app", "Morning & evening sessions", "Follow-up visits"],
  },
  {
    slug: "laboratory",
    title: "Laboratory",
    short: "In-house lab so samples and reports stay in one place.",
    body: "Sample collection and testing happen inside the hospital, so your doctor can review results without sending you elsewhere.",
    image: require("@/assets/images/hospital/laboratory.jpg"),
    points: ["Sample collection on site", "Reports reviewed by your doctor"],
  },
  {
    slug: "sonography",
    title: "Sonography",
    short: "Ultrasound imaging on the same floor as your consultation.",
    body: "A dedicated sonography room lets the doctor order and review an ultrasound during the same visit.",
    image: require("@/assets/images/hospital/sonography-room.jpg"),
    points: ["Dedicated private room", "Same-visit imaging"],
  },
  {
    slug: "pharmacy",
    title: "Pharmacy",
    short: "Fill your prescription before you leave the building.",
    body: "The hospital pharmacy sits beside the waiting lounge, so prescribed medicines are a few steps away.",
    image: require("@/assets/images/hospital/pharmacy.jpg"),
    points: ["Next to the waiting lounge", "Prescriptions filled on site"],
  },
  {
    slug: "emergency",
    title: "Emergency",
    short: "A dedicated emergency room with its own entrance.",
    body: "The emergency room is set apart from the OPD, so urgent cases are seen without passing through the waiting area.",
    image: require("@/assets/images/hospital/emergency-room.jpg"),
    points: ["Separate entrance", "Close to ICU and nursing station"],
  },
  {
    slug: "icu",
    title: "Intensive Care (ICU)",
    short: "Close monitoring for patients who need it most.",
    body: "The ICU is on the same floor as the nursing station, giving critically ill patients continuous attention from the care team.",
    image: require("@/assets/images/hospital/icu.jpg"),
    points: ["Adjacent nursing station", "Restricted, quiet unit"],
  },
  {
    slug: "general-ward",
    title: "General Ward",
    short: "Clean, bright beds for admitted patients.",
    body: "Admitted patients stay in a well-lit general ward with curtained beds, nurse call access and space for a family member.",
    image: require("@/assets/images/hospital/general-ward.jpg"),
    points: ["Privacy curtains", "Natural light"],
  },
  {
    slug: "private-room",
    title: "Private Rooms",
    short: "A private room for patients who want quiet recovery.",
    body: "Private rooms give patients and their families a calm space to recover, with an attendant chair and large windows.",
    image: require("@/assets/images/hospital/private-room.jpg"),
    points: ["Attendant seating", "Quiet and private"],
  },
];

/** Whether the OPD is open right now (India time), and when it next opens. */
export function opdStatus(now = new Date()): { open: boolean; label: string } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  const mins = Number(get("hour")) * 60 + Number(get("minute"));
  const toM = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  if (day !== 0) {
    for (const s of site.opd.sessions) {
      if (mins >= toM(s.start) && mins < toM(s.end)) return { open: true, label: `OPD open · until ${fmt(s.end)}` };
    }
    const next = site.opd.sessions.find((s) => mins < toM(s.start));
    if (next) return { open: false, label: `OPD opens today at ${fmt(next.start)}` };
  }
  const tomorrowIsSunday = day === 6;
  return { open: false, label: `OPD opens ${tomorrowIsSunday ? "Monday" : "tomorrow"} at ${fmt(site.opd.sessions[0].start)}` };
}

function fmt(hhmm: string) {
  const h = Number(hhmm.slice(0, 2));
  const m = hhmm.slice(3, 5);
  return `${h % 12 === 0 ? 12 : h % 12}${m === "00" ? "" : `:${m}`} ${h >= 12 ? "PM" : "AM"}`;
}
