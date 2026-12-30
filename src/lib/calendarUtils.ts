import type { AgendaEvent, OpeningHourRule } from "@/types/restaurant";

export interface ResolvedAgendaEvent extends AgendaEvent {
  isoDate: string;
  dayNumber: string;
  monthShort: string;
  weekdayName: string;
  fullFormattedDate: string;
}

const MONTHS_ES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const MONTHS_SHORT_ES = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

const WEEKDAYS_ES = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];

export const WEEKDAYS_SHORT_ES = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

export function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function getMonthTitleEs(year: number, monthIndex: number): string {
  return `${MONTHS_ES[monthIndex]} ${year}`;
}

export function formatLongDateEs(iso: string): string {
  const date = parseIsoDate(iso);
  const weekday = WEEKDAYS_ES[date.getDay()];
  const day = date.getDate();
  const month = MONTHS_ES[date.getMonth()].toLowerCase();
  return `${weekday} ${day} de ${month}`;
}

/**
 * Returns YYYY-MM-DD in Bogotá timezone (UTC-5).
 */
export function getBogotaTodayIso(referenceDate: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(referenceDate);
}

export function getBogotaOpenStatus(
  hours: OpeningHourRule[],
  referenceDate: Date = new Date()
): { isOpen: boolean; label: string; todayHours: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Bogota",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(referenceDate);

  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  const weekdayPart = parts.find((p) => p.type === "weekday")?.value ?? "Tue";
  const hourPart = Number(parts.find((p) => p.type === "hour")?.value ?? "18");
  const minutePart = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  const dayIndex = weekdayMap[weekdayPart] ?? 2;
  const nowMinutes = hourPart * 60 + minutePart;

  const rule = hours.find((h) => h.daysIndex.includes(dayIndex));
  if (!rule || !rule.opens || !rule.closes) {
    return {
      isOpen: false,
      label: "Hoy cerrado · Abrimos el lunes 4:00 p. m.",
      todayHours: "Cerrado hoy",
    };
  }

  const [openH, openM] = rule.opens.split(":").map(Number);
  const [closeH, closeM] = rule.closes.split(":").map(Number);
  const openMinutes = openH * 60 + openM;
  const closeMinutes = closeH * 60 + closeM;

  if (nowMinutes >= openMinutes && nowMinutes < closeMinutes) {
    return {
      isOpen: true,
      label: `Abierto hoy · ${rule.displayHours}`,
      todayHours: rule.displayHours,
    };
  }

  if (nowMinutes < openMinutes) {
    const opensLabel = openH === 12 ? "12:00 m." : `${openH - 12}:00 p. m.`;
    return {
      isOpen: false,
      label: `Abrimos hoy a las ${opensLabel}`,
      todayHours: rule.displayHours,
    };
  }

  return {
    isOpen: false,
    label: `Cerrado por hoy · ${rule.displayHours}`,
    todayHours: rule.displayHours,
  };
}

/** "12:00" → "12:00 m.", "19:30" → "7:30 p. m.", "00:00" → "12:00 a. m." */
export function formatTime12hEs(hhmm: string): string {
  const [h24, min] = hhmm.split(":").map(Number);
  const suffix = h24 < 12 ? "a. m." : h24 === 12 && min === 0 ? "m." : "p. m.";
  return `${h24 % 12 || 12}:${String(min).padStart(2, "0")} ${suffix}`;
}

/**
 * Generates real seating slots based on Hierba Seca's actual Google Maps schedule:
 * - Sunday (0): Closed ([])
 * - Mon–Thu (1..4): 4:00 p. m. – 10:30 p. m. (kitchen/seating slots before 12:00 a. m. close)
 * - Fri–Sat (5..6): 12:00 m. – 10:30 p. m.
 */
export function getTimeSlotsForDate(isoDate: string): { value: string; label: string; period: "Mediodía" | "Tarde" | "Noche" }[] {
  const date = parseIsoDate(isoDate);
  const day = date.getDay();

  if (day === 0) return [];

  const isWeekend = day === 5 || day === 6;
  const startMinutes = isWeekend ? 12 * 60 : 16 * 60;
  const lastSeatingMinutes = 22 * 60 + 30;
  const slots: { value: string; label: string; period: "Mediodía" | "Tarde" | "Noche" }[] = [];

  for (let m = startMinutes; m <= lastSeatingMinutes; m += 30) {
    const h24 = Math.floor(m / 60);
    const min = m % 60;
    const value = `${String(h24).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
    const label = formatTime12hEs(value);
    const period: "Mediodía" | "Tarde" | "Noche" =
      h24 < 16 ? "Mediodía" : h24 < 19 ? "Tarde" : "Noche";
    slots.push({ value, label, period });
  }

  return slots;
}

/**
 * Resolves upcoming event dates safely (never falling on Sunday, since Hierba Seca is closed Sundays).
 */
export function resolveUpcomingEvents(
  events: AgendaEvent[],
  baseTodayIso: string
): ResolvedAgendaEvent[] {
  const base = parseIsoDate(baseTodayIso);

  return events.map((ev) => {
    const target = new Date(base.getTime());
    target.setDate(target.getDate() + ev.dateOffsetDays);
    if (target.getDay() === 0) {
      target.setDate(target.getDate() + 1);
    }
    return resolveEventOnDate(
      ev,
      toIsoDate(target.getFullYear(), target.getMonth(), target.getDate())
    );
  });
}

export function resolveEventOnDate(
  ev: AgendaEvent,
  isoDate: string
): ResolvedAgendaEvent {
  const date = parseIsoDate(isoDate);
  return {
    ...ev,
    isoDate,
    dayNumber: String(date.getDate()).padStart(2, "0"),
    monthShort: MONTHS_SHORT_ES[date.getMonth()],
    weekdayName: WEEKDAYS_ES[date.getDay()],
    fullFormattedDate: formatLongDateEs(isoDate),
  };
}

export function getNextOpenIsoDate(baseTodayIso: string): string {
  const d = parseIsoDate(baseTodayIso);
  if (d.getDay() === 0) {
    d.setDate(d.getDate() + 1);
  }
  return toIsoDate(d.getFullYear(), d.getMonth(), d.getDate());
}

export interface CalendarCell {
  isoDate: string | null;
  dayNumber: number | null;
  isSunday: boolean;
  isPast: boolean;
  isToday: boolean;
}

export function buildMonthGrid(
  year: number,
  monthIndex: number,
  todayIso: string
): CalendarCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1, 12, 0, 0);
  const daysInMonth = new Date(year, monthIndex + 1, 0, 12, 0, 0).getDate();
  // Monday-first grid: Mon=0 .. Sun=6
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const cells: CalendarCell[] = [];

  for (let i = 0; i < startOffset; i++) {
    cells.push({
      isoDate: null,
      dayNumber: null,
      isSunday: false,
      isPast: false,
      isToday: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const iso = toIsoDate(year, monthIndex, day);
    const current = new Date(year, monthIndex, day, 12, 0, 0);
    cells.push({
      isoDate: iso,
      dayNumber: day,
      isSunday: current.getDay() === 0,
      isPast: iso < todayIso,
      isToday: iso === todayIso,
    });
  }

  return cells;
}

export function buildIcsContent(params: {
  title: string;
  isoDate: string;
  time24: string;
  location: string;
  description: string;
  code: string;
}): string {
  const [y, m, d] = params.isoDate.split("-");
  const [hh, mm] = params.time24.split(":");
  const startHour = Number(hh);
  const endHour = Math.min(23, startHour + 2);
  const dtStart = `${y}${m}${d}T${hh}${mm}00`;
  const dtEnd = `${y}${m}${d}T${String(endHour).padStart(2, "0")}${mm}00`;

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Hierba Seca//Reserva Demo//ES",
    "BEGIN:VEVENT",
    `UID:${params.code}@hierbaseca.demo`,
    `DTSTART;TZID=America/Bogota:${dtStart}`,
    `DTEND;TZID=America/Bogota:${dtEnd}`,
    `SUMMARY:${params.title}`,
    `LOCATION:${params.location}`,
    `DESCRIPTION:${params.description.replace(/\n/g, "\\n")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
