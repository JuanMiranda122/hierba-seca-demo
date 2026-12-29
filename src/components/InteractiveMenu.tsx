"use client";

import React, { useMemo, useState } from "react";
import { Wine } from "lucide-react";
import type { MediaAsset, MenuCategory, MenuItem, RestaurantConfig } from "@/types/restaurant";
import { ResponsivePicture } from "./ResponsivePicture";

interface InteractiveMenuProps {
  menu: RestaurantConfig["menu"];
  media: Record<string, MediaAsset>;
}

/**
 * Chapter II · Physical-card inspired interactive menu replacing missing/PDF menus.
 * Selecting or hovering any dish updates the framed editorial plate & pairing note cleanly.
 */
export function InteractiveMenu({ menu, media }: InteractiveMenuProps) {
  const [activeCategory, setActiveCategory] = useState<MenuCategory["id"]>("todos");
  const [selectedDishId, setSelectedDishId] = useState<string>(menu.items[3]?.id ?? menu.items[0].id);

  const visibleItems = useMemo(() => {
    if (activeCategory === "todos") return menu.items;
    return menu.items.filter((item) => item.category === activeCategory);
  }, [activeCategory, menu.items]);

  const activeDish: MenuItem = useMemo(() => {
    const found = visibleItems.find((item) => item.id === selectedDishId);
    return found ?? visibleItems[0] ?? menu.items[0];
  }, [visibleItems, selectedDishId, menu.items]);

  const activeCategoryObj =
    menu.categories.find((c) => c.id === activeCategory) ?? menu.categories[0];

  const activeAsset = media[activeDish.mediaSlug] ?? media["dish-milanesa"];

  return (
    <section
      id="la-carta"
      className="section section--parchment"
      aria-labelledby="menu-heading"
    >
      <div className="container">
        <div className="menu-header reveal-up">
          <div>
            <div className="chapter-badge">
              <span className="chapter-numeral">{menu.numeral}</span>
              <span className="chapter-rule" aria-hidden="true" />
              <span className="eyebrow">{menu.eyebrow}</span>
            </div>
            <h2 id="menu-heading" className="display-title">
              {menu.title}
            </h2>
            <p className="section-intro">{menu.intro}</p>
          </div>

          <div
            className="menu-tabs"
            role="tablist"
            aria-label="Categorías de la carta"
          >
            {menu.categories.map((cat) => {
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  id={`menu-tab-${cat.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`menu-tab ${isSelected ? "menu-tab--active" : ""}`}
                  onClick={() => {
                    setActiveCategory(cat.id);
                    const nextFirst =
                      cat.id === "todos"
                        ? menu.items[0]
                        : menu.items.find((i) => i.category === cat.id);
                    if (nextFirst) setSelectedDishId(nextFirst.id);
                  }}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="menu-layout">
          <div className="menu-card-sheet reveal-up" role="tabpanel">
            <div className="menu-card-sheet__top">
              <div>
                <h3 className="menu-card-sheet__heading">
                  {activeCategoryObj.label}
                </h3>
                <p
                  style={{
                    margin: "0.15rem 0 0",
                    fontSize: "0.84rem",
                    color: "var(--ink-muted)",
                  }}
                >
                  {activeCategoryObj.subtitle}
                </p>
              </div>
              <span className="menu-card-sheet__count tabular">
                {visibleItems.length} referencias
              </span>
            </div>

            <ul className="menu-list">
              {visibleItems.map((item) => {
                const isHighlighted = item.id === activeDish.id;
                return (
                  <li key={item.id} className="menu-item">
                    <button
                      type="button"
                      id={`dish-${item.id}`}
                      className={`menu-item__btn ${
                        isHighlighted ? "menu-item__btn--selected" : ""
                      }`}
                      onClick={() => setSelectedDishId(item.id)}
                      onMouseEnter={() => setSelectedDishId(item.id)}
                      aria-pressed={isHighlighted}
                    >
                      <div className="menu-item__row">
                        <span className="menu-item__name">{item.name}</span>
                        <span className="menu-item__leader" aria-hidden="true" />
                        <span className="menu-item__price tabular">
                          {item.priceFormatted}
                        </span>
                      </div>

                      <p className="menu-item__desc">{item.description}</p>

                      {(item.badge || (item.allergens && item.allergens.length > 0)) && (
                        <div className="menu-item__meta">
                          {item.badge && (
                            <span className="menu-badge">{item.badge}</span>
                          )}
                          {item.allergens && item.allergens.length > 0 && (
                            <span className="menu-allergens">
                              Alérgenos: {item.allergens.join(" · ")}
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>

            <p className="menu-footnote">{menu.footnote}</p>
          </div>

          <aside className="menu-showcase reveal-up" aria-live="polite">
            <div className="editorial-frame">
              <ResponsivePicture
                asset={activeAsset}
                priority={false}
                eager={true}
                frameless={true}
                showCaption={false}
              />
              <div className="menu-showcase__note">
                <p className="menu-showcase__label">
                  Nota de mesa · {activeDish.priceFormatted}
                </p>
                <h4 className="menu-showcase__title">{activeDish.name}</h4>
                {activeDish.pairingNote && (
                  <p className="menu-showcase__pairing">
                    <Wine
                      size={14}
                      style={{
                        display: "inline-block",
                        verticalAlign: "-2px",
                        marginRight: "0.4rem",
                        color: "var(--terracotta)",
                      }}
                      aria-hidden="true"
                    />
                    {activeDish.pairingNote}
                  </p>
                )}
                <p
                  style={{
                    margin: "0.65rem 0 0",
                    fontSize: "0.72rem",
                    color: "var(--ink-muted)",
                    opacity: 0.85,
                  }}
                >
                  {activeAsset.caption}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
