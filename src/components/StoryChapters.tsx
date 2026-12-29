import React from "react";
import type { EditorialChapter, MediaAsset } from "@/types/restaurant";
import { ResponsivePicture } from "./ResponsivePicture";

interface StoryChaptersProps {
  chapters: EditorialChapter[];
  media: Record<string, MediaAsset>;
}

/**
 * Chapter I · Enoteca della Valpolicella–inspired familiar, handmade editorial storytelling.
 */
export function StoryChapters({ chapters, media }: StoryChaptersProps) {
  const chapter = chapters[0];
  const asset = media[chapter.mediaSlug];

  return (
    <section id="la-casa" className="section" aria-labelledby="story-heading">
      <div className="container">
        <div className="story-grid">
          <div className="story-visual reveal-up">
            <div className="parallax-media">
              <ResponsivePicture asset={asset} priority={false} />
            </div>
            <div className="story-handnote">
              <span>{chapter.handwrittenNote}</span>
              <span>{chapter.code}</span>
            </div>
          </div>

          <div className="story-body reveal-up">
            <div className="chapter-badge">
              <span className="chapter-numeral">{chapter.numeral}</span>
              <span className="chapter-rule" aria-hidden="true" />
              <span className="eyebrow">{chapter.eyebrow}</span>
            </div>

            <h2 id="story-heading" className="display-title">
              {chapter.title}
            </h2>

            <p className="story-lead">{chapter.lead}</p>

            {chapter.body.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}

            <div className="story-pillars">
              <div>
                <span className="story-pillar__num">01</span>
                <h3 className="story-pillar__title">Cocina a la vista</h3>
                <p className="story-pillar__text">
                  Recetas honestas de raíz mediterránea y oficio argentino preparadas frente a la mesa.
                </p>
              </div>
              <div>
                <span className="story-pillar__num">02</span>
                <h3 className="story-pillar__title">Barra botánica</h3>
                <p className="story-pillar__text">
                  Destilados, vermuts y tragos de autor como nuestro celebrado Semilla.
                </p>
              </div>
              <div>
                <span className="story-pillar__num">03</span>
                <h3 className="story-pillar__title">Atmósfera íntima</h3>
                <p className="story-pillar__text">
                  Luz de vela, música curada y el ritmo tranquilo de una casa hecha a mano.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
