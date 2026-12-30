"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  Download,
  MessageCircle,
  Minus,
  Plus,
  RotateCcw,
  XCircle,
} from "lucide-react";
import type { RestaurantConfig } from "@/types/restaurant";
import {
  WEEKDAYS_SHORT_ES,
  buildIcsContent,
  buildMonthGrid,
  formatLongDateEs,
  formatTime12hEs,
  getMonthTitleEs,
  getNextOpenIsoDate,
  getTimeSlotsForDate,
  parseIsoDate,
  resolveUpcomingEvents,
  toIsoDate,
} from "@/lib/calendarUtils";
import {
  ApiRequestError,
  cancelReservationApi,
  createReservationApi,
  downloadReservationIcsApi,
  fetchDailyAvailability,
  fetchMonthlyCalendar,
  isLiveApiEnabled,
  type ApiEvent,
  type BookingMode,
  type DailyAvailability,
  type MonthlyCalendar,
  type SlotReason,
} from "@/lib/reservationsApi";
import { useExperience } from "./SmoothScrollProvider";

interface ReservationCalendarSectionProps {
  config: RestaurantConfig;
  initialTodayIso: string;
}

interface ConfirmedReservation {
  code: string;
  /** Solo existen en reservas creadas por la API. */
  status?: string;
  manageToken?: string;
  whatsappNumber?: string | null;
  mode: BookingMode;
  isoDate: string;
  dateFormatted: string;
  time24: string;
  timeLabel: string;
  guests: number;
  zoneLabel: string;
  occasion: string;
  eventTitle?: string;
  guestName: string;
  guestPhone: string;
  notes: string;
}

interface SlotOption {
  value: string;
  label: string;
  available: boolean;
  low: boolean;
  hint?: string;
}

interface FormError {
  /** Selección a la que pertenece: al cambiarla, el error deja de mostrarse. */
  key: string;
  message: string;
  suggestedTimes: string[];
}

const SLOT_REASONS: Record<SlotReason, string> = {
  FULL: "Sin cupo en este horario",
  PAST_LEAD_TIME: "Requiere al menos 60 minutos de anticipación",
  BLACKOUT: "Horario bloqueado por evento o cierre parcial",
};

const STATUS_LABELS: Record<string, string> = {
  CONFIRMED: "Reserva confirmada",
  PENDING_REVIEW: "Solicitud pendiente de revisión",
  CANCELLED: "Reserva cancelada",
};

const toBanner = (ev: ApiEvent) => ({
  title: ev.title,
  meta: [
    `${formatTime12hEs(ev.startTime)} – ${formatTime12hEs(ev.endTime)}`,
    ev.maxSpots ? `${ev.maxSpots} cupos` : "",
  ]
    .filter(Boolean)
    .join(" · "),
});

const createDemoCode = (iso: string) =>
  `HS-${iso.slice(5).replace("-", "")}-${Math.floor(1000 + Math.random() * 9000)}`;

const errorMessage = (err: unknown) =>
  err instanceof ApiRequestError
    ? err.message
    : "Ocurrió un error inesperado. Inténtalo de nuevo.";

/**
 * Chapter IV · Interactive On-Page Reservation Calendar
 * Directly replaces chaotic Instagram DM bookings with a tactile monthly calendar
 * aware of real opening hours (closed Sundays, Fri–Sat lunch + dinner, Mon–Thu evenings),
 * event nights, table/private event modes, instant Confirmation Pass, .ics download, and WhatsApp sync.
 */
export function ReservationCalendarSection({
  config,
  initialTodayIso,
}: ReservationCalendarSectionProps) {
  const { reservation, events, brand } = config;
  const { subscribeBookingIntent } = useExperience();

  const defaultIso = useMemo(
    () => getNextOpenIsoDate(initialTodayIso),
    [initialTodayIso]
  );
  const initialDateObj = useMemo(() => parseIsoDate(defaultIso), [defaultIso]);

  const resolvedEvents = useMemo(
    () => resolveUpcomingEvents(events.items, initialTodayIso),
    [events.items, initialTodayIso]
  );

  const eventByIso = useMemo(() => {
    const map = new Map<string, (typeof resolvedEvents)[number]>();
    resolvedEvents.forEach((ev) => map.set(ev.isoDate, ev));
    return map;
  }, [resolvedEvents]);

  const [mode, setMode] = useState<BookingMode>("table");
  const [viewYear, setViewYear] = useState<number>(initialDateObj.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(initialDateObj.getMonth());
  const [selectedIso, setSelectedIso] = useState<string>(defaultIso);
  const [selectedTime, setSelectedTime] = useState<string>("19:30");
  const [guests, setGuests] = useState<number>(2);
  const [occasion, setOccasion] = useState<string>(reservation.occasions[0]);
  const [guestName, setGuestName] = useState<string>("");
  const [guestPhone, setGuestPhone] = useState<string>("");
  const [guestEmail, setGuestEmail] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [intentEventSlug, setIntentEventSlug] = useState<string>();
  const [formError, setFormError] = useState<FormError | null>(null);
  const [passError, setPassError] = useState<string>("");
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [confirmed, setConfirmed] = useState<ConfirmedReservation | null>(null);
  const [refreshTick, setRefreshTick] = useState<number>(0);
  // data null = la consulta de esa clave falló.
  const [calendar, setCalendar] = useState<{
    month: string;
    data: MonthlyCalendar | null;
  } | null>(null);
  const [daily, setDaily] = useState<{
    key: string;
    data: DailyAvailability | null;
  } | null>(null);
  const idempotencyRef = useRef<{ fingerprint: string; key: string } | null>(
    null
  );

  const zone = reservation.zones[0];
  const visibleMonth = toIsoDate(viewYear, viewMonth, 1).slice(0, 7);
  const selectionKey = `${selectedIso}|${guests}|${mode}`;
  const dailyKey = `${selectionKey}|${refreshTick}`;

  useEffect(() => {
    if (!isLiveApiEnabled) return;
    const controller = new AbortController();
    const save = (data: MonthlyCalendar | null) => {
      if (!controller.signal.aborted) setCalendar({ month: visibleMonth, data });
    };
    fetchMonthlyCalendar(visibleMonth, controller.signal).then(save, () =>
      save(null)
    );
    return () => controller.abort();
  }, [visibleMonth, refreshTick]);

  useEffect(() => {
    if (!isLiveApiEnabled) return;
    const controller = new AbortController();
    const save = (data: DailyAvailability | null) => {
      if (!controller.signal.aborted) setDaily({ key: dailyKey, data });
    };
    fetchDailyAvailability(
      { date: selectedIso, guests, mode },
      controller.signal
    ).then(save, () => save(null));
    return () => controller.abort();
  }, [dailyKey, selectedIso, guests, mode]);

  const calendarLoaded = calendar?.month === visibleMonth;
  const calendarFailed = calendarLoaded && !calendar.data;
  const liveDays = useMemo(
    () =>
      new Map(
        (calendarLoaded ? calendar.data?.days : undefined)?.map((d) => [d.date, d])
      ),
    [calendarLoaded, calendar]
  );
  const dailyLoading = isLiveApiEnabled && daily?.key !== dailyKey;
  const dayData = daily?.key === dailyKey ? daily.data : null;
  const dailyFailed = isLiveApiEnabled && !dailyLoading && !dayData;

  const todayDateObj = useMemo(
    () => parseIsoDate(initialTodayIso),
    [initialTodayIso]
  );

  // Subscribe to external booking intents triggered from Agenda or Private Events cards
  useEffect(() => {
    return subscribeBookingIntent((intent) => {
      idempotencyRef.current = null;
      setConfirmed(null);
      setFormError(null);
      setMode(intent.mode);
      setIntentEventSlug(intent.eventSlug);

      if (intent.isoDate) {
        setSelectedIso(intent.isoDate);
        const d = parseIsoDate(intent.isoDate);
        setViewYear(d.getFullYear());
        setViewMonth(d.getMonth());
      }

      if (intent.guests) {
        setGuests(intent.guests);
      } else {
        setGuests(intent.mode === "private" ? 10 : 2);
      }

      if (intent.occasion) {
        setOccasion(intent.occasion);
      }
    });
  }, [subscribeBookingIntent]);

  const monthCells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth, initialTodayIso),
    [viewYear, viewMonth, initialTodayIso]
  );

  const timeSlots = useMemo<SlotOption[]>(
    () =>
      isLiveApiEnabled
        ? (dayData?.slots ?? []).map((s) => ({
            value: s.time,
            label: formatTime12hEs(s.time),
            available: s.available,
            low: s.lowAvailability,
            hint: s.reason
              ? SLOT_REASONS[s.reason]
              : s.lowAvailability
                ? "Últimos cupos"
                : undefined,
          }))
        : getTimeSlotsForDate(selectedIso).map(({ value, label }) => ({
            value,
            label,
            available: true,
            low: false,
          })),
    [dayData, selectedIso]
  );

  const visibleError = formError?.key === selectionKey ? formError : null;
  // Tras un 409 el comensal elige la nueva hora; no se le cambia en silencio.
  const mustPickTime = Boolean(visibleError?.suggestedTimes.length);

  const selectedSlotObj = useMemo(() => {
    const open = timeSlots.filter((s) => s.available);
    const chosen = open.find((s) => s.value === selectedTime);
    if (chosen || mustPickTime) return chosen;
    return (
      open.find((s) => s.value === "19:30") ??
      open[Math.floor(open.length / 2)]
    );
  }, [timeSlots, selectedTime, mustPickTime]);

  const demoEvent = eventByIso.get(selectedIso);
  const selectedEvents = isLiveApiEnabled
    ? (dayData?.events ?? []).map(toBanner)
    : demoEvent
      ? [
          {
            title: demoEvent.title,
            meta: `${demoEvent.time} · ${demoEvent.spotsLabel}`,
          },
        ]
      : [];

  const isPrevMonthDisabled =
    viewYear < todayDateObj.getFullYear() ||
    (viewYear === todayDateObj.getFullYear() &&
      viewMonth <= todayDateObj.getMonth());

  const goPrevMonth = () => {
    if (isPrevMonthDisabled) return;
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const minGuests = mode === "private" ? 2 : 1;
  const maxGuests = mode === "private" ? 28 : 6;

  const startNewReservation = () => {
    idempotencyRef.current = null;
    setConfirmed(null);
    setPassError("");
    setFormError(null);
    setRefreshTick((t) => t + 1);
  };

  const handleModeSwitch = (nextMode: BookingMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setConfirmed(null);
    if (nextMode === "private" && guests < 7) {
      setGuests(8);
      setOccasion("Evento privado / Grupo");
    } else if (nextMode === "table" && guests > 6) {
      setGuests(2);
      setOccasion(reservation.occasions[0]);
    }
  };

  const submitLiveReservation = async (time: string) => {
    const dayEvents = dayData?.events ?? [];
    // Velada elegida en la agenda o, si no, la que esté en curso a la hora reservada.
    const event =
      dayEvents.find((ev) => ev.slug === intentEventSlug) ??
      dayEvents.find((ev) => ev.startTime <= time && time < ev.endTime);
    const payload = {
      date: selectedIso,
      time,
      guests,
      mode,
      guestName: guestName.trim(),
      guestPhone: guestPhone.trim(),
      guestEmail,
      occasion,
      notes,
      eventSlug: event?.slug,
    };
    const fingerprint = JSON.stringify(payload);
    if (idempotencyRef.current?.fingerprint !== fingerprint) {
      idempotencyRef.current = { fingerprint, key: crypto.randomUUID() };
    }

    setIsBusy(true);
    try {
      const res = await createReservationApi(payload, idempotencyRef.current.key);
      idempotencyRef.current = null;
      setPassError("");
      setConfirmed({
        code: res.code,
        status: res.status,
        manageToken: res.manageToken,
        whatsappNumber: res.restaurant.whatsappNumber,
        mode: res.mode,
        isoDate: res.date,
        dateFormatted: formatLongDateEs(res.date),
        time24: res.time,
        timeLabel: formatTime12hEs(res.time),
        guests: res.guests,
        zoneLabel: res.zone.name,
        occasion: res.occasion ?? "",
        eventTitle: event?.title,
        guestName: res.guestName,
        guestPhone: res.guestPhone,
        notes: res.notes ?? "",
      });
      setRefreshTick((t) => t + 1);
    } catch (err) {
      const suggested =
        err instanceof ApiRequestError ? err.details?.suggestedTimes : undefined;
      setFormError({
        key: selectionKey,
        message:
          err instanceof ApiRequestError && err.code === "VALIDATION_ERROR"
            ? "Revisa tu nombre, WhatsApp y correo e inténtalo de nuevo."
            : errorMessage(err),
        suggestedTimes: Array.isArray(suggested) ? suggested : [],
      });
      if (err instanceof ApiRequestError && err.status === 409) {
        setRefreshTick((t) => t + 1);
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fail = (message: string) =>
      setFormError({ key: selectionKey, message, suggestedTimes: [] });

    if (guestName.trim().length < 2) {
      fail("Por favor escribe tu nombre para registrar la reserva.");
      return;
    }
    if (
      /[^+\d\s()-]/.test(guestPhone) ||
      guestPhone.replace(/\D/g, "").length < 7
    ) {
      fail("Ingresa un número de WhatsApp o celular válido.");
      return;
    }
    if (guestEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail.trim())) {
      fail("Revisa el correo electrónico o déjalo vacío.");
      return;
    }
    if (!selectedSlotObj) {
      fail("Selecciona una fecha abierta (lunes a sábado) con horarios disponibles.");
      return;
    }

    setFormError(null);
    if (isLiveApiEnabled) {
      void submitLiveReservation(selectedSlotObj.value);
      return;
    }

    setConfirmed({
      code: createDemoCode(selectedIso),
      mode,
      isoDate: selectedIso,
      dateFormatted: formatLongDateEs(selectedIso),
      time24: selectedSlotObj.value,
      timeLabel: selectedSlotObj.label,
      guests,
      zoneLabel: mode === "private" ? "Salón privado / A coordinar" : zone.label,
      occasion,
      eventTitle: demoEvent?.title,
      guestName: guestName.trim(),
      guestPhone: guestPhone.trim(),
      notes: notes.trim(),
    });
  };

  const handleCancel = async () => {
    if (!confirmed?.manageToken) return;
    const { code, manageToken } = confirmed;
    setPassError("");
    setIsBusy(true);
    try {
      const { status } = await cancelReservationApi(code, manageToken);
      setConfirmed((prev) => (prev?.code === code ? { ...prev, status } : prev));
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setPassError(errorMessage(err));
    } finally {
      setIsBusy(false);
    }
  };

  const handleDownloadIcs = async () => {
    if (!confirmed) return;
    if (confirmed.manageToken) {
      setPassError("");
      try {
        saveIcs(
          await downloadReservationIcsApi(confirmed.code, confirmed.manageToken),
          `reserva-${confirmed.code}.ics`
        );
      } catch (err) {
        setPassError(errorMessage(err));
      }
      return;
    }
    const content = buildIcsContent({
      title: `Reserva en ${brand.name} (${confirmed.guests} pers.)`,
      isoDate: confirmed.isoDate,
      time24: confirmed.time24,
      location: brand.address,
      description: `Código: ${confirmed.code}\nNombre: ${confirmed.guestName}\nAmbiente: ${confirmed.zoneLabel}\nOcasión: ${confirmed.occasion}`,
      code: confirmed.code,
    });
    saveIcs(content, `reserva-hierba-seca-${confirmed.isoDate}.ics`);
  };

  const saveIcs = (content: string, filename: string) => {
    const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const buildWhatsAppUrl = (res: ConfirmedReservation) => {
    const typeLabel =
      res.mode === "private" ? "Solicitud de Evento Privado" : "Reserva de Mesa";
    const lines = [
      `Hola ${brand.name}, comparto mi ${typeLabel}:`,
      `• Código: ${res.code}`,
      res.status ? `• Estado: ${STATUS_LABELS[res.status] ?? res.status}` : "",
      `• Fecha: ${res.dateFormatted}`,
      `• Hora: ${res.timeLabel}`,
      `• Personas: ${res.guests}`,
      `• Ambiente: ${res.zoneLabel}`,
      `• Ocasión: ${res.occasion}`,
      res.eventTitle ? `• Velada: ${res.eventTitle}` : "",
      `• Nombre: ${res.guestName}`,
      `• Teléfono: ${res.guestPhone}`,
      res.notes ? `• Nota: ${res.notes}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    return `https://wa.me/${res.whatsappNumber || brand.whatsappNumber}?text=${encodeURIComponent(lines)}`;
  };

  const passTitle = (res: ConfirmedReservation) =>
    res.status === "CANCELLED"
      ? `Tu reserva quedó cancelada, ${res.guestName}.`
      : res.status === "PENDING_REVIEW"
        ? `Recibimos tu solicitud, ${res.guestName}.`
        : `Te esperamos, ${res.guestName}.`;

  const apiNotice = (
    <div className="api-notice" role="alert">
      <p>
        No pudimos consultar la disponibilidad en este momento. Revisa tu
        conexión o inténtalo de nuevo.
      </p>
      <button
        type="button"
        className="btn btn--outline btn--sm"
        onClick={() => setRefreshTick((t) => t + 1)}
      >
        <RotateCcw size={13} aria-hidden="true" />
        <span>Reintentar</span>
      </button>
    </div>
  );

  return (
    <section
      id="reservar"
      className="section section--parchment"
      aria-labelledby="reservation-heading"
    >
      <div className="container">
        <div className="reveal-up">
          <div className="chapter-badge">
            <span className="chapter-numeral">{reservation.numeral}</span>
            <span className="chapter-rule" aria-hidden="true" />
            <span className="eyebrow">{reservation.eyebrow}</span>
          </div>

          <h2 id="reservation-heading" className="display-title">
            {reservation.title}
          </h2>
          <p className="section-intro">{reservation.intro}</p>
        </div>

        <div className="reservation-shell reveal-up">
          <div className="reservation-mode-bar">
            <div className="mode-switch" role="tablist" aria-label="Tipo de reserva">
              <button
                type="button"
                id="mode-table-btn"
                role="tab"
                aria-selected={mode === "table"}
                className={`mode-switch__btn ${
                  mode === "table" ? "mode-switch__btn--active" : ""
                }`}
                onClick={() => handleModeSwitch("table")}
              >
                Reservar mesa (1–6)
              </button>
              <button
                type="button"
                id="mode-private-btn"
                role="tab"
                aria-selected={mode === "private"}
                className={`mode-switch__btn ${
                  mode === "private" ? "mode-switch__btn--active" : ""
                }`}
                onClick={() => handleModeSwitch("private")}
              >
                Grupos y eventos (7–28)
              </button>
            </div>

            <div className="reservation-legend" aria-label="Leyenda del calendario">
              <span className="legend-item">
                <span className="legend-dot legend-dot--event" aria-hidden="true" />
                <span>Velada en agenda</span>
              </span>
              <span className="legend-item">
                <span className="legend-dot legend-dot--closed" aria-hidden="true" />
                <span>Domingos cerrado</span>
              </span>
            </div>
          </div>

          <div className="reservation-grid">
            {/* LEFT: Interactive Monthly Calendar */}
            <div className="calendar-pane">
              <div className="calendar-head">
                <h3 className="calendar-month-title">
                  {getMonthTitleEs(viewYear, viewMonth)}
                </h3>
                <div className="calendar-nav">
                  <button
                    type="button"
                    className="calendar-nav-btn"
                    onClick={goPrevMonth}
                    disabled={isPrevMonthDisabled}
                    aria-label="Mes anterior"
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="calendar-nav-btn"
                    onClick={goNextMonth}
                    aria-label="Mes siguiente"
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="calendar-weekdays" aria-hidden="true">
                {WEEKDAYS_SHORT_ES.map((d) => (
                  <div key={d} className="calendar-weekday">
                    {d}
                  </div>
                ))}
              </div>

              <div
                className="calendar-days"
                role="grid"
                aria-label={`Calendario de disponibilidad para ${getMonthTitleEs(
                  viewYear,
                  viewMonth
                )}`}
              >
                {monthCells.map((cell, idx) => {
                  if (!cell.isoDate || !cell.dayNumber) {
                    return <div key={`empty-${idx}`} aria-hidden="true" />;
                  }

                  const liveDay = liveDays.get(cell.isoDate);
                  const isPast = liveDay?.isPast ?? cell.isPast;
                  const disabled = liveDay?.isClosed ?? (cell.isSunday || isPast);
                  const isSelected = cell.isoDate === selectedIso;
                  const dayEvent = isLiveApiEnabled
                    ? liveDay?.events[0]
                    : eventByIso.get(cell.isoDate);

                  return (
                    <button
                      key={cell.isoDate}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        setSelectedIso(cell.isoDate!);
                        setIntentEventSlug(undefined);
                        setConfirmed(null);
                      }}
                      aria-pressed={isSelected}
                      aria-label={`${formatLongDateEs(cell.isoDate)}${
                        disabled && !isPast ? " (Cerrado)" : ""
                      }${dayEvent ? ` — Velada: ${dayEvent.title}` : ""}`}
                      className={[
                        "calendar-day tabular",
                        cell.isToday ? "calendar-day--today" : "",
                        isSelected ? "calendar-day--selected" : "",
                        disabled ? "calendar-day--disabled" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      <span>{cell.dayNumber}</span>
                      {dayEvent && !disabled && (
                        <span
                          className="calendar-day__event-dot"
                          title={dayEvent.title}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedEvents.map((ev) => (
                <div key={ev.title} className="calendar-event-banner">
                  <p className="calendar-event-banner__label">
                    Velada programada en esta fecha
                  </p>
                  <p className="calendar-event-banner__title">
                    {ev.title}
                  </p>
                  <p className="calendar-event-banner__meta">
                    {ev.meta}
                  </p>
                </div>
              ))}

              {calendarFailed && !dailyFailed && apiNotice}

              <p className="calendar-policy">{reservation.policyNote}</p>
            </div>

            {/* RIGHT: Real-schedule Slots, Details & Instant Confirmation Pass */}
            <div className="booking-pane">
              <div className="booking-selected-date">
                <div>
                  <span className="booking-selected-date__label">
                    Fecha seleccionada
                  </span>
                  <p className="booking-selected-date__value">
                    {formatLongDateEs(selectedIso)}
                  </p>
                </div>
                <span className="eyebrow" style={{ fontSize: "0.7rem" }}>
                  {parseIsoDate(selectedIso).getDay() >= 5
                    ? "Servicio continuo · 12 m.–12 a. m."
                    : "Servicio noche · 4 p. m.–12 a. m."}
                </span>
              </div>

              {confirmed ? (
                <div className="confirmation-pass" role="status" aria-live="polite">
                  <span className="confirmation-pass__badge">
                    <CalendarCheck2 size={16} aria-hidden="true" />
                    <span>
                      {confirmed.status
                        ? (STATUS_LABELS[confirmed.status] ?? confirmed.status)
                        : confirmed.mode === "private"
                          ? "Solicitud de evento registrada"
                          : "Reserva pre-confirmada"}
                    </span>
                  </span>
                  <h4 className="confirmation-pass__title">
                    {passTitle(confirmed)}
                  </h4>
                  <span className="confirmation-pass__code tabular">
                    Código de pase: {confirmed.code}
                  </span>

                  <dl className="confirmation-pass__details">
                    <div>
                      <dt className="confirmation-pass__dt">Fecha</dt>
                      <dd className="confirmation-pass__dd">
                        {confirmed.dateFormatted}
                      </dd>
                    </div>
                    <div>
                      <dt className="confirmation-pass__dt">Hora</dt>
                      <dd className="confirmation-pass__dd tabular">
                        {confirmed.timeLabel}
                      </dd>
                    </div>
                    <div>
                      <dt className="confirmation-pass__dt">Invitados</dt>
                      <dd className="confirmation-pass__dd tabular">
                        {confirmed.guests}{" "}
                        {confirmed.guests === 1 ? "persona" : "personas"}
                      </dd>
                    </div>
                    <div>
                      <dt className="confirmation-pass__dt">Ambiente</dt>
                      <dd className="confirmation-pass__dd">
                        {confirmed.zoneLabel}
                      </dd>
                    </div>
                  </dl>

                  {!confirmed.status && (
                    <p
                      style={{
                        fontSize: "0.82rem",
                        color: "var(--ink-muted)",
                        margin: "0 0 1rem",
                      }}
                    >
                      En versión en producción, este pase se sincroniza directo con el
                      libro de mesa y envía confirmación automática por WhatsApp o correo.
                    </p>
                  )}
                  {passError && (
                    <p className="form-error" role="alert" style={{ marginBottom: "1rem" }}>
                      {passError}
                    </p>
                  )}

                  <div className="confirmation-pass__actions">
                    <a
                      href={buildWhatsAppUrl(confirmed)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn--primary btn--sm"
                    >
                      <MessageCircle size={14} aria-hidden="true" />
                      <span>Enviar pase por WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleDownloadIcs}
                      className="btn btn--outline btn--sm"
                    >
                      <Download size={14} aria-hidden="true" />
                      <span>Guardar en calendario (.ics)</span>
                    </button>
                    {confirmed.manageToken && confirmed.status !== "CANCELLED" && (
                      <button
                        type="button"
                        onClick={handleCancel}
                        disabled={isBusy}
                        className="btn btn--outline btn--sm"
                      >
                        <XCircle size={14} aria-hidden="true" />
                        <span>Cancelar reserva</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={startNewReservation}
                      className="btn btn--ghost btn--sm"
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      <span>Nueva reserva</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate>
                  <div className="form-block">
                    <span className="form-label">
                      1. Elige tu horario disponible
                    </span>
                    {dailyFailed && apiNotice}
                    {dailyLoading && (
                      <p className="booking-note" role="status">
                        Consultando disponibilidad…
                      </p>
                    )}
                    {dayData?.summary.availableSlots === 0 && (
                      <p className="booking-note" role="status">
                        {dayData.isClosed
                          ? (dayData.blackoutReason ??
                            "El restaurante no recibe reservas en esta fecha.")
                          : "No quedan horarios disponibles para esta fecha y número de personas."}
                      </p>
                    )}
                    <div className="slots-grid" role="radiogroup" aria-label="Horarios disponibles">
                      {timeSlots.map((slot) => {
                        const active = slot.value === selectedSlotObj?.value;
                        return (
                          <button
                            key={slot.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            disabled={!slot.available}
                            title={slot.hint}
                            className={[
                              "slot-chip tabular",
                              active ? "slot-chip--active" : "",
                              slot.available ? "" : "slot-chip--disabled",
                              slot.low ? "slot-chip--low" : "",
                            ]
                              .filter(Boolean)
                              .join(" ")}
                            onClick={() => setSelectedTime(slot.value)}
                          >
                            {slot.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="form-block form-inputs-row">
                    <div>
                      <span className="form-label">2. Personas</span>
                      <div className="guest-stepper">
                        <button
                          type="button"
                          className="stepper-btn"
                          onClick={() => setGuests((g) => Math.max(minGuests, g - 1))}
                          disabled={guests <= minGuests}
                          aria-label="Disminuir número de personas"
                        >
                          <Minus size={14} aria-hidden="true" />
                        </button>
                        <span className="stepper-value tabular">
                          {guests} {guests === 1 ? "persona" : "personas"}
                        </span>
                        <button
                          type="button"
                          className="stepper-btn"
                          onClick={() => setGuests((g) => Math.min(maxGuests, g + 1))}
                          disabled={guests >= maxGuests}
                          aria-label="Aumentar número de personas"
                        >
                          <Plus size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="booking-occasion" className="form-label">
                        Ocasión
                      </label>
                      <select
                        id="booking-occasion"
                        className="select-input"
                        value={occasion}
                        onChange={(e) => setOccasion(e.target.value)}
                      >
                        {!reservation.occasions.includes(occasion) && (
                          <option value={occasion}>{occasion}</option>
                        )}
                        {reservation.occasions.map((occ) => (
                          <option key={occ} value={occ}>
                            {occ}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <p className="booking-note" title={zone.note}>
                    Ambiente único: {zone.label}
                  </p>

                  <div className="form-block form-inputs-row">
                    <div>
                      <label htmlFor="booking-name" className="form-label">
                        Tu nombre *
                      </label>
                      <input
                        id="booking-name"
                        type="text"
                        required
                        maxLength={120}
                        autoComplete="name"
                        placeholder="Ej. Camila Duarte"
                        className="text-input"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                      />
                    </div>

                    <div>
                      <label htmlFor="booking-phone" className="form-label">
                        WhatsApp / Celular *
                      </label>
                      <input
                        id="booking-phone"
                        type="tel"
                        required
                        maxLength={32}
                        autoComplete="tel"
                        placeholder="Ej. 310 555 0198"
                        className="text-input"
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-block">
                    <label htmlFor="booking-email" className="form-label">
                      Correo electrónico (opcional)
                    </label>
                    <input
                      id="booking-email"
                      type="email"
                      autoComplete="email"
                      placeholder="Ej. camila@correo.com"
                      className="text-input"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                    />
                  </div>

                  <div className="form-block">
                    <label htmlFor="booking-notes" className="form-label">
                      Notas o alergias (opcional)
                    </label>
                    <input
                      id="booking-notes"
                      type="text"
                      maxLength={500}
                      placeholder="Ej. Mesa tranquila para aniversario, preferencia de vino tinto..."
                      className="text-input"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>

                  {visibleError && (
                    <div role="alert">
                      <p className="form-error">{visibleError.message}</p>
                      {visibleError.suggestedTimes.length > 0 && (
                        <div className="slot-suggestions">
                          {visibleError.suggestedTimes.map((t) => (
                            <button
                              key={t}
                              type="button"
                              className="slot-chip tabular"
                              onClick={() => {
                                setSelectedTime(t);
                                setFormError(null);
                              }}
                            >
                              {formatTime12hEs(t)}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div style={{ marginTop: "1.1rem" }}>
                    <button
                      type="submit"
                      id="submit-reservation-btn"
                      className="btn btn--primary"
                      style={{ width: "100%" }}
                      disabled={isBusy || !selectedSlotObj}
                    >
                      <CalendarCheck2 size={16} aria-hidden="true" />
                      <span>
                        {mode === "private"
                          ? "Generar solicitud de evento privado"
                          : selectedSlotObj
                            ? `Confirmar mesa · ${selectedSlotObj.label}`
                            : "Elige un horario"}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
