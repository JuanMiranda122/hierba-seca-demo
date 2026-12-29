import React from "react";
import { ArrowUpRight, Clock, MapPin, Navigation, Star } from "lucide-react";
import type { RestaurantConfig } from "@/types/restaurant";
import { getBogotaOpenStatus } from "@/lib/calendarUtils";

interface ReviewsAndLocationProps {
  config: RestaurantConfig;
}

/**
 * Chapter V · Real verified Google Maps 5-star reviews + exact Bogotá Chapinero Alto location,
 * live schedule awareness, embedded map, and 1-tap navigation to Google Maps & Waze.
 */
export function ReviewsAndLocation({ config }: ReviewsAndLocationProps) {
  const { reviews, brand, hours } = config;
  const openStatus = getBogotaOpenStatus(hours);

  return (
    <section id="visita" className="section" aria-labelledby="reviews-heading">
      <div className="container">
        <div className="reveal-up">
          <div className="chapter-badge">
            <span className="chapter-numeral">{reviews.numeral}</span>
            <span className="chapter-rule" aria-hidden="true" />
            <span className="eyebrow">{reviews.eyebrow}</span>
          </div>

          <h2 id="reviews-heading" className="display-title">
            {reviews.title}
          </h2>
          <p className="section-intro">{reviews.intro}</p>
        </div>

        <div className="reviews-summary-bar reveal-up">
          <div className="reviews-summary-bar__rating">
            <span className="reviews-summary-bar__score tabular">
              {brand.ratingValue.toFixed(1)}
            </span>
            <div>
              <div className="stars-row" aria-label="4.8 de 5 estrellas">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star
                    key={i}
                    size={15}
                    fill="currentColor"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <p
                style={{
                  margin: "0.2rem 0 0",
                  fontSize: "0.82rem",
                  color: "var(--ink-muted)",
                }}
              >
                Basado en {brand.reviewCount} reseñas reales en Google Maps · Ticket promedio {brand.averageTicket}
              </p>
            </div>
          </div>

          <a
            href={brand.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--outline btn--sm"
          >
            <span>Ver ficha en Google Maps</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>

        <div className="reviews-grid">
          {reviews.items.map((rev) => (
            <article key={rev.id} className="review-card reveal-up">
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.5rem",
                  }}
                >
                  <span className="review-card__tag">{rev.highlightTag}</span>
                  <span className="stars-row" aria-label={`${rev.rating} estrellas`}>
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        size={12}
                        fill="currentColor"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    ))}
                  </span>
                </div>
                <blockquote className="review-card__quote">
                  “{rev.quoteEs}”
                </blockquote>
              </div>

              <footer className="review-card__footer">
                <div>
                  <div className="review-card__author">{rev.author}</div>
                  <div className="review-card__badge">{rev.badge}</div>
                </div>
                <span className="review-card__badge">{rev.relativeDate}</span>
              </footer>
            </article>
          ))}
        </div>

        {/* Location, Real Hours & Embedded Map */}
        <div className="location-grid">
          <div className="location-card reveal-up">
            <div>
              <span className="eyebrow">
                <MapPin size={13} aria-hidden="true" />
                <span>Cómo llegar · {brand.neighborhood}</span>
              </span>

              <h3
                className="serif"
                style={{
                  fontSize: "clamp(1.75rem, 2.8vw, 2.3rem)",
                  fontWeight: 400,
                  margin: "0.55rem 0 0.4rem",
                  lineHeight: 1.12,
                }}
              >
                {brand.address}
              </h3>

              <p
                style={{
                  margin: 0,
                  fontSize: "0.9rem",
                  color: "var(--ink-muted)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.45rem",
                }}
              >
                <Clock size={14} color="var(--terracotta)" aria-hidden="true" />
                <span>{openStatus.label}</span>
              </p>

              <ul className="hours-list" aria-label="Horarios de atención">
                {hours.map((rule) => (
                  <li key={rule.label} className="hours-row">
                    <span className="hours-row__day">{rule.label}</span>
                    <span
                      className={`hours-row__time tabular ${
                        !rule.opens ? "hours-row__time--closed" : ""
                      }`}
                    >
                      {rule.displayHours}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="location-actions">
              <a
                href={brand.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                id="open-google-maps-btn"
                className="btn btn--primary btn--sm"
              >
                <MapPin size={14} aria-hidden="true" />
                <span>Abrir en Google Maps</span>
              </a>

              <a
                href={brand.wazeUrl}
                target="_blank"
                rel="noopener noreferrer"
                id="open-waze-btn"
                className="btn btn--outline btn--sm"
              >
                <Navigation size={14} aria-hidden="true" />
                <span>Ir con Waze</span>
              </a>

              <a
                href={brand.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--ghost btn--sm"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                <span>{brand.instagramHandle}</span>
              </a>
            </div>
          </div>

          <div className="map-frame-wrap reveal-up">
            <iframe
              title={`Mapa de ubicación de ${brand.name} en ${brand.address}`}
              src={brand.mapsEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="map-iframe"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
