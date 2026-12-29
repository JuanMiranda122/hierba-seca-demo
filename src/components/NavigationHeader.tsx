"use client";

import React, { useEffect, useState } from "react";
import { ArrowUpRight, CalendarDays, MapPin, UtensilsCrossed } from "lucide-react";
import type { RestaurantConfig } from "@/types/restaurant";
import { BotanicalMark } from "./BotanicalMark";
import { useExperience } from "./SmoothScrollProvider";

interface NavigationHeaderProps {
  brand: RestaurantConfig["brand"];
}

const CHAPTER_NAV = [
  { numeral: "I", title: "La Casa", hint: "Historia & espíritu", href: "#la-casa" },
  { numeral: "II", title: "La Carta", hint: "Cocina & barra", href: "#la-carta" },
  { numeral: "III", title: "Agenda & Veladas", hint: "Eventos privados", href: "#agenda" },
  { numeral: "IV", title: "Reservar Mesa", hint: "Calendario en línea", href: "#reservar" },
  { numeral: "V", title: "Reseñas & Visita", hint: "Horarios & mapa", href: "#visita" },
];

/**
 * Header featuring a Tripletta-inspired expressive circular graphic menu icon button
 * paired with an Enoteca della Valpolicella–inspired Roman-numeral editorial index sheet.
 */
export function NavigationHeader({ brand }: NavigationHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { scrollToTarget } = useExperience();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    if (menuOpen) {
      document.addEventListener("keydown", onKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const handleNavigate = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    e.preventDefault();
    setMenuOpen(false);
    scrollToTarget(href);
  };

  return (
    <>
      <header className="site-header">
        <div className="container site-header__inner">
          <a
            href="#inicio"
            onClick={(e) => handleNavigate(e, "#inicio")}
            className="brand-lockup"
            aria-label={`${brand.name} — Inicio`}
          >
            <BotanicalMark className="brand-lockup__mark" />
            <span className="brand-lockup__text">
              <span className="brand-lockup__name">{brand.name}</span>
              <span className="brand-lockup__meta">
                {brand.neighborhood} · {brand.city}
              </span>
            </span>
          </a>

          <nav className="header-nav-desktop" aria-label="Navegación principal">
            {CHAPTER_NAV.slice(0, 4).map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleNavigate(e, item.href)}
                className="header-nav-link"
              >
                {item.title}
              </a>
            ))}
          </nav>

          <div className="header-actions">
            <a
              href="#reservar"
              id="header-reserve-cta"
              onClick={(e) => handleNavigate(e, "#reservar")}
              className="btn btn--primary btn--sm header-cta-desktop"
            >
              <CalendarDays size={15} aria-hidden="true" />
              <span>Reservar</span>
            </a>

            {/* Tripletta-inspired iconic graphic menu toggle */}
            <button
              type="button"
              id="editorial-menu-trigger"
              className="menu-icon-trigger"
              aria-expanded={menuOpen}
              aria-controls="editorial-nav-overlay"
              aria-label={menuOpen ? "Cerrar menú de navegación" : "Abrir índice de navegación"}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <span className="menu-icon-trigger__label">
                {menuOpen ? "Cerrar" : "Índice"}
              </span>
              <span className="menu-icon-trigger__disc" aria-hidden="true">
                <span className="menu-icon-bars">
                  <span className="menu-icon-bar menu-icon-bar--top" />
                  <span className="menu-icon-bar menu-icon-bar--mid" />
                  <span className="menu-icon-bar menu-icon-bar--bot" />
                </span>
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Full-screen editorial chapter index overlay */}
      {menuOpen && (
        <div
          id="editorial-nav-overlay"
          className="nav-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Índice de Hierba Seca"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMenuOpen(false);
          }}
        >
          <div className="nav-sheet">
            <div>
              <div className="nav-sheet__top">
                <span className="eyebrow">Índice · {brand.name}</span>
                <button
                  type="button"
                  className="menu-icon-trigger"
                  aria-expanded="true"
                  aria-label="Cerrar menú"
                  onClick={() => setMenuOpen(false)}
                >
                  <span className="menu-icon-trigger__label">Cerrar</span>
                  <span className="menu-icon-trigger__disc" aria-hidden="true">
                    <span className="menu-icon-bars">
                      <span className="menu-icon-bar menu-icon-bar--top" />
                      <span className="menu-icon-bar menu-icon-bar--mid" />
                      <span className="menu-icon-bar menu-icon-bar--bot" />
                    </span>
                  </span>
                </button>
              </div>

              <ul className="nav-sheet__list">
                {CHAPTER_NAV.map((item) => (
                  <li key={item.href} className="nav-sheet__item">
                    <a
                      href={item.href}
                      onClick={(e) => handleNavigate(e, item.href)}
                      className="nav-sheet__link"
                    >
                      <span className="nav-sheet__link-main">
                        <span className="nav-sheet__numeral">{item.numeral}</span>
                        <span className="nav-sheet__title">{item.title}</span>
                      </span>
                      <span className="nav-sheet__hint">{item.hint}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="nav-sheet__footer">
              <p className="nav-sheet__meta">
                <strong>{brand.address}</strong>
              </p>
              <p className="nav-sheet__meta">
                Lun–Jue 4:00 p. m. – 12:00 a. m. · Vie–Sáb 12:00 m. – 12:00 a. m. · Dom cerrado
              </p>
              <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap", marginTop: "0.35rem" }}>
                <a
                  href={brand.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--outline btn--sm"
                >
                  <MapPin size={14} aria-hidden="true" />
                  <span>Google Maps</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
                <a
                  href={brand.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--outline btn--sm"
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
          </div>
        </div>
      )}

      {/* Mobile 1-tap quick action bar (Menu & Reserve always within thumb reach) */}
      <nav className="mobile-dock" aria-label="Accesos rápidos móviles">
        <a
          href="#la-carta"
          onClick={(e) => handleNavigate(e, "#la-carta")}
          className="btn btn--outline btn--sm"
        >
          <UtensilsCrossed size={14} aria-hidden="true" />
          <span>La Carta</span>
        </a>
        <a
          href="#reservar"
          onClick={(e) => handleNavigate(e, "#reservar")}
          className="btn btn--primary btn--sm"
        >
          <CalendarDays size={14} aria-hidden="true" />
          <span>Reservar Mesa</span>
        </a>
      </nav>
    </>
  );
}
