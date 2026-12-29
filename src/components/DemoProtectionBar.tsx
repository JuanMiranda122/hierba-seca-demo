"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, Sparkles, X } from "lucide-react";
import type { RestaurantConfig } from "@/types/restaurant";

interface DemoProtectionBarProps {
  demoBanner: RestaurantConfig["demoBanner"];
}

export function DemoProtectionBar({ demoBanner }: DemoProtectionBarProps) {
  const [open, setOpen] = useState(false);

  if (!demoBanner.enabled) return null;

  return (
    <aside aria-label="Aviso de versión de demostración" className="demo-ribbon">
      <div className="container demo-ribbon__inner">
        <p className="demo-ribbon__text">
          <span className="demo-ribbon__seal" aria-hidden="true" />
          <span>{demoBanner.label}</span>
        </p>

        <button
          type="button"
          id="demo-diagnostic-toggle"
          className="demo-ribbon__btn"
          aria-expanded={open}
          aria-controls="demo-diagnostic-panel"
          onClick={() => setOpen((v) => !v)}
        >
          <Sparkles size={12} aria-hidden="true" />
          <span>Diagnóstico digital</span>
          {open ? (
            <ChevronUp size={13} aria-hidden="true" />
          ) : (
            <ChevronDown size={13} aria-hidden="true" />
          )}
        </button>
      </div>

      {open && (
        <div id="demo-diagnostic-panel" className="demo-diagnostic-panel">
          <div className="container">
            <div className="demo-diagnostic-panel__header">
              <div>
                <h2 className="demo-diagnostic-panel__title">
                  {demoBanner.diagnosticsTitle}
                </h2>
                <p className="demo-diagnostic-panel__sub">
                  {demoBanner.diagnosticsSubtitle}
                </p>
              </div>
              <button
                type="button"
                className="demo-ribbon__btn"
                onClick={() => setOpen(false)}
                aria-label="Cerrar diagnóstico comercial"
              >
                <X size={13} aria-hidden="true" />
                <span>Cerrar</span>
              </button>
            </div>

            <div className="demo-diagnostic-grid">
              {demoBanner.pains.map((item, idx) => (
                <div key={idx} className="demo-diagnostic-card">
                  <p className="demo-diagnostic-card__pain">
                    0{idx + 1} · {item.pain}
                  </p>
                  <p className="demo-diagnostic-card__solution">
                    {item.solution}
                  </p>
                  <p className="demo-diagnostic-card__impact">{item.impact}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
