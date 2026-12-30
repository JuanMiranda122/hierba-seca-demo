"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarPlus, Check, Sparkles } from "lucide-react";
import type { RestaurantConfig } from "@/types/restaurant";
import {
  getBogotaTodayIso,
  resolveEventOnDate,
  resolveUpcomingEvents,
  toIsoDate,
} from "@/lib/calendarUtils";
import { fetchMonthlyCalendar, isLiveApiEnabled } from "@/lib/reservationsApi";
import { useExperience } from "./SmoothScrollProvider";

interface EventsAgendaProps {
  events: RestaurantConfig["events"];
  initialTodayIso: string;
}

/**
 * Chapter III · Agenda & Veladas + "Reserva tu Evento Privado"
 * Functional inspiration from Cantina del Sol (events calendar + private event booking),
 * crafted completely in Hierba Seca's intimate, handmade editorial aesthetic.
 */
export function EventsAgenda({ events, initialTodayIso }: EventsAgendaProps) {
  const { triggerBookingIntent } = useExperience();

  const [liveDates, setLiveDates] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    if (!isLiveApiEnabled) return;
    const controller = new AbortController();
    const [year, month, day] = getBogotaTodayIso().split("-").map(Number);
    const daysLeft = new Date(year, month, 0).getDate() - day;
    const months = [toIsoDate(year, month - 1, 1).slice(0, 7)];
    if (daysLeft < 14) {
      const next = new Date(year, month, 1);
      months.push(toIsoDate(next.getFullYear(), next.getMonth(), 1).slice(0, 7));
    }

    Promise.all(months.map((m) => fetchMonthlyCalendar(m, controller.signal)))
      .then((calendars) => {
        const dates = new Map<string, string>();
        for (const { date, isPast, events: dayEvents } of calendars.flatMap(
          (c) => c.days
        )) {
          if (isPast) continue;
          for (const { slug } of dayEvents) {
            if (!dates.has(slug)) dates.set(slug, date);
          }
        }
        setLiveDates(dates);
      })
      .catch(() => {
        // Sin backend se conservan las fechas de resolveUpcomingEvents.
      });
    return () => controller.abort();
  }, []);

  const resolvedEvents = useMemo(
    () =>
      resolveUpcomingEvents(events.items, initialTodayIso).map((ev) => {
        const liveDate = liveDates.get(ev.id);
        return liveDate ? resolveEventOnDate(ev, liveDate) : ev;
      }),
    [events.items, initialTodayIso, liveDates]
  );

  return (
    <section id="agenda" className="section" aria-labelledby="agenda-heading">
      <div className="container">
        <div className="reveal-up">
          <div className="chapter-badge">
            <span className="chapter-numeral">{events.numeral}</span>
            <span className="chapter-rule" aria-hidden="true" />
            <span className="eyebrow">{events.eyebrow}</span>
          </div>

          <h2 id="agenda-heading" className="display-title">
            {events.title}
          </h2>
          <p className="section-intro">{events.intro}</p>
        </div>

        <div className="events-grid">
          {resolvedEvents.map((ev) => (
            <article key={ev.id} className="event-card reveal-up">
              <div className="event-stamp" aria-label={ev.fullFormattedDate}>
                <span className="event-stamp__month">{ev.monthShort}</span>
                <span className="event-stamp__day tabular">{ev.dayNumber}</span>
              </div>

              <div>
                <span className="event-card__cat">
                  {ev.category} · {ev.weekdayName}
                </span>
                <h3 className="event-card__title">{ev.title}</h3>
                <p className="event-card__desc">{ev.description}</p>

                <div className="event-card__footer">
                  <span className="event-card__time tabular">
                    {ev.time} · <strong>{ev.spotsLabel}</strong>
                  </span>
                  <button
                    type="button"
                    id={`book-event-${ev.id}`}
                    className="btn btn--outline btn--sm"
                    onClick={() =>
                      triggerBookingIntent({
                        mode: "table",
                        isoDate: ev.isoDate,
                        guests: ev.suggestedGuests,
                        eventTitle: ev.title,
                        eventSlug: ev.id,
                        occasion: `Velada: ${ev.fixedDayLabel}`,
                      })
                    }
                  >
                    <CalendarPlus size={14} aria-hidden="true" />
                    <span>Reservar esta fecha</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Dedicated "Reserva tu evento privado" editorial band */}
        <div className="private-events-panel reveal-up" id="eventos-privados">
          <div className="private-events-panel__top">
            <div>
              <span
                className="eyebrow"
                style={{ color: "#dec092" }}
              >
                <Sparkles size={13} aria-hidden="true" />
                <span>Celebraciones a puerta cerrada</span>
              </span>
              <h3 className="private-events-panel__title">
                {events.privateSectionTitle}
              </h3>
              <p className="private-events-panel__lead">
                {events.privateSectionLead}
              </p>
            </div>

            <button
              type="button"
              id="private-event-cta"
              className="btn btn--light"
              onClick={() =>
                triggerBookingIntent({
                  mode: "private",
                  guests: 12,
                  occasion: "Evento privado / Grupo",
                })
              }
            >
              <span>Cotizar y apartar fecha</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>

          <div className="private-options-grid">
            {events.privateOptions.map((opt) => (
              <div key={opt.id} className="private-option">
                <div>
                  <span className="private-option__guests">
                    {opt.guestsRange}
                  </span>
                  <h4 className="private-option__title">{opt.title}</h4>
                  <p className="private-option__desc">{opt.description}</p>
                  <ul className="private-option__list">
                    {opt.includes.map((inc, idx) => (
                      <li
                        key={idx}
                        style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}
                      >
                        <Check size={13} color="#dec092" aria-hidden="true" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  style={{
                    color: "var(--paper)",
                    borderColor: "rgba(246, 241, 231, 0.28)",
                    alignSelf: "flex-start",
                  }}
                  onClick={() =>
                    triggerBookingIntent({
                      mode: "private",
                      guests: opt.id === "aniversario" ? 4 : opt.id === "cena-privada" ? 12 : 20,
                      occasion: opt.title,
                    })
                  }
                >
                  <span>Elegir este formato</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
