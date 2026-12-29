import React from "react";
import type { RestaurantConfig } from "@/types/restaurant";
import { BotanicalMark } from "./BotanicalMark";
import { SmoothAnchorLink } from "./SmoothAnchorLink";

interface EditorialFooterProps {
  config: RestaurantConfig;
}

export function EditorialFooter({ config }: EditorialFooterProps) {
  const { brand, footer, hours } = config;

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-stamps" aria-label="Sellos de la casa">
          {footer.stamps.map((stamp) => (
            <span key={stamp} className="footer-stamp">
              {stamp}
            </span>
          ))}
        </div>

        <div className="footer-grid">
          <div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "0.75rem" }}>
              <BotanicalMark className="brand-lockup__mark" />
              <div>
                <div
                  className="serif"
                  style={{ fontSize: "1.65rem", lineHeight: 1, color: "var(--paper)" }}
                >
                  {brand.name}
                </div>
                <div
                  style={{
                    fontSize: "0.72rem",
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    color: "rgba(246, 241, 231, 0.65)",
                    marginTop: "0.2rem",
                  }}
                >
                  {brand.neighborhood} · {brand.city}
                </div>
              </div>
            </div>
            <p className="footer-quote">“{footer.closingQuote}”</p>
          </div>

          <div>
            <h3 className="footer-col-title">Capítulos</h3>
            <ul className="footer-links">
              <li>
                <SmoothAnchorLink href="#la-casa">I · La Casa</SmoothAnchorLink>
              </li>
              <li>
                <SmoothAnchorLink href="#la-carta">II · La Carta</SmoothAnchorLink>
              </li>
              <li>
                <SmoothAnchorLink href="#agenda">III · Agenda & Veladas</SmoothAnchorLink>
              </li>
              <li>
                <SmoothAnchorLink href="#reservar">IV · Reservar en Línea</SmoothAnchorLink>
              </li>
              <li>
                <SmoothAnchorLink href="#visita">V · Reseñas & Visita</SmoothAnchorLink>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="footer-col-title">Visita & Horarios</h3>
            <ul className="footer-links">
              <li>{brand.address}</li>
              {hours.map((h) => (
                <li key={h.label} className="tabular">
                  {h.label}: {h.displayHours}
                </li>
              ))}
              <li>
                <a
                  href={brand.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Instagram {brand.instagramHandle}
                </a>
              </li>
              <li>
                <a
                  href={brand.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Ver en Google Maps
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {brand.name} · {brand.city}, {brand.country}
          </span>
          <span>{footer.demoNotice}</span>
        </div>
      </div>
    </footer>
  );
}
