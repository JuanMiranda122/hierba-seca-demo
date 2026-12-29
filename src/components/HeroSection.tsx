import React from "react";
import { ArrowDownRight, CalendarDays, Star, UtensilsCrossed } from "lucide-react";
import type { RestaurantConfig } from "@/types/restaurant";
import { ResponsivePicture } from "./ResponsivePicture";
import { SmoothAnchorLink } from "./SmoothAnchorLink";

interface HeroSectionProps {
  config: RestaurantConfig;
}

/**
 * Layer 1 Critical Path SSR Hero:
 * All headline copy, reservation CTA, menu access, schedule, and priority hero media
 * render directly on the server before any client script hydrates.
 */
export function HeroSection({ config }: HeroSectionProps) {
  const { hero, brand, media } = config;
  const heroAsset = media[hero.mediaSlug];

  return (
    <section id="inicio" className="hero" aria-labelledby="hero-heading">
      <div className="container">
        <div className="hero__grid">
          <div className="hero__content">
            <div className="hero__eyebrow-row">
              <span className="eyebrow">{hero.eyebrow}</span>
              <span className="hero__status-note">{brand.priceRange}</span>
            </div>

            <h1 id="hero-heading" className="hero__title">
              {hero.headlineLine1}{" "}
              <em>{hero.headlineAccent}</em>{" "}
              {hero.headlineLine2}
            </h1>

            <p className="hero__lead">{hero.description}</p>

            <div className="hero__actions">
              <SmoothAnchorLink
                href="#reservar"
                id="hero-reserve-cta"
                className="btn btn--primary"
              >
                <CalendarDays size={16} aria-hidden="true" />
                <span>{hero.primaryCta}</span>
              </SmoothAnchorLink>

              <SmoothAnchorLink
                href="#la-carta"
                id="hero-menu-cta"
                className="btn btn--outline"
              >
                <UtensilsCrossed size={16} aria-hidden="true" />
                <span>{hero.secondaryCta}</span>
                <ArrowDownRight size={15} aria-hidden="true" />
              </SmoothAnchorLink>
            </div>

            <div className="hero__facts">
              <div>
                <span className="hero__fact-label">Horarios</span>
                <span className="hero__fact-value tabular">
                  Lun–Jue 4 p. m. · Vie–Sáb 12 m.
                </span>
              </div>
              <div>
                <span className="hero__fact-label">Cocina & Barra</span>
                <span className="hero__fact-value">
                  Mediterránea · Argentina · Vinos
                </span>
              </div>
              <div>
                <span className="hero__fact-label">Ubicación</span>
                <span className="hero__fact-value">
                  {brand.neighborhood}, {brand.city}
                </span>
              </div>
            </div>
          </div>

          <div className="hero__visual-wrap">
            <div className="parallax-media">
              <ResponsivePicture asset={heroAsset} priority={true} />
            </div>

            <div className="hero__floating-note">
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <span className="hero__rating-score tabular">
                    {brand.ratingValue.toFixed(1)}
                  </span>
                  <span className="stars-row" aria-label={`${brand.ratingValue} de 5 estrellas`}>
                    {[0, 1, 2, 3, 4].map((i) => (
                      <Star
                        key={i}
                        size={13}
                        fill="currentColor"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    ))}
                  </span>
                </div>
                <p className="hero__rating-copy">
                  {brand.reviewCount} reseñas verificadas en Google Maps
                </p>
              </div>

              <SmoothAnchorLink
                href="#visita"
                className="btn btn--ghost btn--sm"
                aria-label="Leer reseñas verificadas"
              >
                <span>Ver voces</span>
                <ArrowDownRight size={14} aria-hidden="true" />
              </SmoothAnchorLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
