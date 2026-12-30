export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "") || "";
export const isLiveApiEnabled = Boolean(API_BASE_URL);

const RESTAURANT = "hierba-seca";
const ZONE = "salon";

export type BookingMode = "table" | "private";

export interface ApiEvent {
  slug: string;
  title: string;
  category: string;
  description: string;
  startTime: string;
  endTime: string;
  maxSpots: number | null;
}

export interface CalendarDay {
  date: string;
  dayOfWeek: number;
  isPast: boolean;
  isClosed: boolean;
  closedReason: string | null;
  hasPartialBlackout: boolean;
  blackoutReason: string | null;
  hasEvent: boolean;
  events: ApiEvent[];
}

export interface MonthlyCalendar {
  days: CalendarDay[];
  maxAutoPartySize: number;
  maxPrivatePartySize: number;
}

export type SlotReason = "PAST_LEAD_TIME" | "BLACKOUT" | "FULL";

export interface DailyAvailability {
  bookingFlow: "INSTANT_CONFIRM" | "MANUAL_REVIEW";
  isClosed: boolean;
  closedReason: string | null;
  blackoutReason: string | null;
  operatingWindow: {
    opensAt: string;
    closesAt: string;
    lastSeatingAt: string;
  } | null;
  events: ApiEvent[];
  summary: { totalSlots: number; availableSlots: number };
  slots: {
    time: string;
    available: boolean;
    lowAvailability: boolean;
    reason?: SlotReason;
  }[];
}

export interface CreateReservationPayload {
  date: string;
  time: string;
  guests: number;
  mode: BookingMode;
  guestName: string;
  guestPhone: string;
  guestEmail?: string;
  occasion?: string;
  notes?: string;
  eventSlug?: string;
}

export interface ApiReservation {
  code: string;
  status: string;
  mode: BookingMode;
  restaurant: { whatsappNumber: string | null };
  zone: { slug: string; name: string };
  date: string;
  time: string;
  guests: number;
  guestName: string;
  guestPhone: string;
  occasion: string | null;
  notes: string | null;
}

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, init);
  } catch (err) {
    if (init.signal?.aborted) throw err;
    throw new ApiRequestError(
      0,
      "NETWORK_ERROR",
      "No pudimos conectar con el sistema de reservas. Inténtalo de nuevo en un momento."
    );
  }
  if (!res.ok) {
    const error = (await res.json().catch(() => null))?.error;
    throw new ApiRequestError(
      res.status,
      error?.code ?? "UNKNOWN_ERROR",
      error?.message ?? "El sistema de reservas respondió con un error.",
      error?.details
    );
  }
  return res;
}

async function requestData<T>(path: string, init?: RequestInit): Promise<T> {
  const body: { data: T } = await (await request(path, init)).json();
  return body.data;
}

export function fetchMonthlyCalendar(month: string, signal?: AbortSignal) {
  const query = new URLSearchParams({ restaurant: RESTAURANT, month });
  return requestData<MonthlyCalendar>(`/availability/calendar?${query}`, {
    signal,
  });
}

export function fetchDailyAvailability(
  params: { date: string; guests: number; mode: BookingMode },
  signal?: AbortSignal
) {
  const query = new URLSearchParams({
    restaurant: RESTAURANT,
    zone: ZONE,
    date: params.date,
    guests: String(params.guests),
    mode: params.mode,
  });
  return requestData<DailyAvailability>(`/availability?${query}`, { signal });
}

export function createReservationApi(
  payload: CreateReservationPayload,
  idempotencyKey: string
) {
  return requestData<ApiReservation & { manageToken: string }>("/reservations", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    // El backend rechaza "" en los opcionales; JSON.stringify omite los undefined.
    body: JSON.stringify({
      ...payload,
      restaurant: RESTAURANT,
      zone: ZONE,
      guestEmail: payload.guestEmail?.trim() || undefined,
      occasion: payload.occasion?.trim() || undefined,
      notes: payload.notes?.trim() || undefined,
      eventSlug: payload.eventSlug?.trim() || undefined,
    }),
  });
}

export async function downloadReservationIcsApi(
  code: string,
  manageToken: string
): Promise<string> {
  const res = await request(`/reservations/${encodeURIComponent(code)}/ics`, {
    headers: { "X-Manage-Token": manageToken },
  });
  return res.text();
}

export function cancelReservationApi(
  code: string,
  manageToken: string,
  reason?: string
) {
  return requestData<ApiReservation>(
    `/reservations/${encodeURIComponent(code)}/cancel`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Manage-Token": manageToken,
      },
      body: JSON.stringify(reason?.trim() ? { reason: reason.trim() } : {}),
    }
  );
}
