"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  Download,
  MessageCircle,
  Minus,
  Plus,
  RotateCcw,
} from "lucide-react";
import type { RestaurantConfig } from "@/types/restaurant";
import {
  WEEKDAYS_SHORT_ES,
  buildIcsContent,
  buildMonthGrid,
  formatLongDateEs,
  getMonthTitleEs,
  getNextOpenIsoDate,
  getTimeSlotsForDate,
  parseIsoDate,
  resolveUpcomingEvents,
} from "@/lib/calendarUtils";
import { useExperience } from "./SmoothScrollProvider";

interface ReservationCalendarSectionProps {
  config: RestaurantConfig;
  initialTodayIso: string;
}

interface ConfirmedReservation {
  code: string;
  mode: "table" | "private";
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

  const [mode, setMode] = useState<"table" | "private">("table");
  const [viewYear, setViewYear] = useState<number>(initialDateObj.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(initialDateObj.getMonth());
  const [selectedIso, setSelectedIso] = useState<string>(defaultIso);
  const [selectedTime, setSelectedTime] = useState<string>("19:30");
  const [guests, setGuests] = useState<number>(2);
  const [selectedZoneId, setSelectedZoneId] = useState<string>(
    reservation.zones[0].id
  );
  const [occasion, setOccasion] = useState<string>(reservation.occasions[0]);
  const [guestName, setGuestName] = useState<string>("");
  const [guestPhone, setGuestPhone] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [confirmed, setConfirmed] = useState<ConfirmedReservation | null>(null);

  const todayDateObj = useMemo(
    () => parseIsoDate(initialTodayIso),
    [initialTodayIso]
  );

  // Subscribe to external booking intents triggered from Agenda or Private Events cards
  useEffect(() => {
    return subscribeBookingIntent((intent) => {
      setConfirmed(null);
      setErrorMsg("");
      setMode(intent.mode);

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

  const timeSlots = useMemo(
    () => getTimeSlotsForDate(selectedIso),
    [selectedIso]
  );

  const effectiveSelectedTime = useMemo(() => {
    if (timeSlots.some((s) => s.value === selectedTime)) return selectedTime;
    return (
      timeSlots.find((s) => s.value === "19:30")?.value ??
      timeSlots[Math.floor(timeSlots.length / 2)]?.value ??
      timeSlots[0]?.value ??
      "19:30"
    );
  }, [timeSlots, selectedTime]);

  const selectedEvent = eventByIso.get(selectedIso);
  const selectedSlotObj =
    timeSlots.find((s) => s.value === effectiveSelectedTime) ?? timeSlots[0];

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

  const minGuests = mode === "private" ? 8 : 1;
  const maxGuests = mode === "private" ? 28 : 8;

  const handleModeSwitch = (nextMode: "table" | "private") => {
    setMode(nextMode);
    setConfirmed(null);
    if (nextMode === "private" && guests < 8) {
      setGuests(10);
      setOccasion("Evento privado / Grupo");
    } else if (nextMode === "table" && guests > 8) {
      setGuests(2);
      setOccasion(reservation.occasions[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) {
      setErrorMsg("Por favor escribe tu nombre para registrar la reserva.");
      return;
    }
    if (!guestPhone.trim() || guestPhone.replace(/\D/g, "").length < 7) {
      setErrorMsg("Ingresa un número de WhatsApp o celular válido.");
      return;
    }
    if (!selectedSlotObj) {
      setErrorMsg("Selecciona una fecha abierta (lunes a sábado).");
      return;
    }

    setErrorMsg("");
    const zoneObj =
      reservation.zones.find((z) => z.id === selectedZoneId) ??
      reservation.zones[0];
    const codeSuffix = Math.floor(1000 + Math.random() * 9000);

    setConfirmed({
      code: `HS-${selectedIso.slice(5).replace("-", "")}-${codeSuffix}`,
      mode,
      isoDate: selectedIso,
      dateFormatted: formatLongDateEs(selectedIso),
      time24: selectedSlotObj.value,
      timeLabel: selectedSlotObj.label,
      guests,
      zoneLabel: mode === "private" ? "Salón privado / A coordinar" : zoneObj.label,
      occasion,
      eventTitle: selectedEvent?.title,
      guestName: guestName.trim(),
      guestPhone: guestPhone.trim(),
      notes: notes.trim(),
    });
  };

  const handleDownloadIcs = () => {
    if (!confirmed) return;
    const content = buildIcsContent({
      title: `Reserva en ${brand.name} (${confirmed.guests} pers.)`,
      isoDate: confirmed.isoDate,
      time24: confirmed.time24,
      location: brand.address,
      description: `Código: ${confirmed.code}\nNombre: ${confirmed.guestName}\nAmbiente: ${confirmed.zoneLabel}\nOcasión: ${confirmed.occasion}`,
      code: confirmed.code,
    });

    const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `reserva-hierba-seca-${confirmed.isoDate}.ics`;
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

    return `https://wa.me/${brand.whatsappNumber}?text=${encodeURIComponent(lines)}`;
  };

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
                Reservar mesa (1–8)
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
                Evento privado (8–28)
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

                  const disabled = cell.isSunday || cell.isPast;
                  const isSelected = cell.isoDate === selectedIso;
                  const dayEvent = eventByIso.get(cell.isoDate);

                  return (
                    <button
                      key={cell.isoDate}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        setSelectedIso(cell.isoDate!);
                        setConfirmed(null);
                      }}
                      aria-pressed={isSelected}
                      aria-label={`${formatLongDateEs(cell.isoDate)}${
                        cell.isSunday ? " (Cerrado)" : ""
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

              {selectedEvent && (
                <div className="calendar-event-banner">
                  <p className="calendar-event-banner__label">
                    Velada programada en esta fecha
                  </p>
                  <p className="calendar-event-banner__title">
                    {selectedEvent.title}
                  </p>
                  <p className="calendar-event-banner__meta">
                    {selectedEvent.time} · {selectedEvent.spotsLabel}
                  </p>
                </div>
              )}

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
                      {confirmed.mode === "private"
                        ? "Solicitud de evento registrada"
                        : "Reserva pre-confirmada"}
                    </span>
                  </span>
                  <h4 className="confirmation-pass__title">
                    Te esperamos, {confirmed.guestName}.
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
                    <button
                      type="button"
                      onClick={() => setConfirmed(null)}
                      className="btn btn--ghost btn--sm"
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      <span>Modificar</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate>
                  <div className="form-block">
                    <span className="form-label">
                      1. Elige tu horario disponible
                    </span>
                    <div className="slots-grid" role="radiogroup" aria-label="Horarios disponibles">
                      {timeSlots.map((slot) => {
                        const active = slot.value === effectiveSelectedTime;
                        return (
                          <button
                            key={slot.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            className={`slot-chip tabular ${
                              active ? "slot-chip--active" : ""
                            }`}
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

                  {mode === "table" && (
                    <div className="form-block">
                      <span className="form-label">3. Ambiente preferido</span>
                      <div className="zones-grid">
                        {reservation.zones.map((zone) => {
                          const active = selectedZoneId === zone.id;
                          return (
                            <button
                              key={zone.id}
                              type="button"
                              className={`zone-card ${
                                active ? "zone-card--active" : ""
                              }`}
                              onClick={() => setSelectedZoneId(zone.id)}
                              aria-pressed={active}
                            >
                              <span className="zone-card__title">{zone.label}</span>
                              <span className="zone-card__note">{zone.note}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="form-block form-inputs-row">
                    <div>
                      <label htmlFor="booking-name" className="form-label">
                        Tu nombre *
                      </label>
                      <input
                        id="booking-name"
                        type="text"
                        required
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
                        autoComplete="tel"
                        placeholder="Ej. 310 555 0198"
                        className="text-input"
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-block">
                    <label htmlFor="booking-notes" className="form-label">
                      Notas o alergias (opcional)
                    </label>
                    <input
                      id="booking-notes"
                      type="text"
                      placeholder="Ej. Mesa tranquila para aniversario, preferencia de vino tinto..."
                      className="text-input"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>

                  {errorMsg && (
                    <p className="form-error" role="alert">
                      {errorMsg}
                    </p>
                  )}

                  <div style={{ marginTop: "1.1rem" }}>
                    <button
                      type="submit"
                      id="submit-reservation-btn"
                      className="btn btn--primary"
                      style={{ width: "100%" }}
                    >
                      <CalendarCheck2 size={16} aria-hidden="true" />
                      <span>
                        {mode === "private"
                          ? "Generar solicitud de evento privado"
                          : `Confirmar mesa · ${selectedSlotObj?.label ?? ""}`}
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
