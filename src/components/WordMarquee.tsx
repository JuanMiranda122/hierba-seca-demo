"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useExperience } from "./SmoothScrollProvider";

interface WordMarqueeProps {
  words: string[];
  secondaryWords: string[];
}

/**
 * Amici-inspired editorial animated word carousel:
 * Two opposing infinite typographic ribbons powered by GSAP on the shared motion clock,
 * gently responding to scroll cadence and pausing cleanly on hover or reduced-motion.
 */
export function WordMarquee({ words, secondaryWords }: WordMarqueeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackPrimaryRef = useRef<HTMLDivElement>(null);
  const trackSecondaryRef = useRef<HTMLDivElement>(null);
  const { prefersReducedMotion } = useExperience();

  useEffect(() => {
    if (prefersReducedMotion) return;
    if (!trackPrimaryRef.current || !trackSecondaryRef.current || !containerRef.current) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const primaryTween = gsap.to(trackPrimaryRef.current, {
        xPercent: -50,
        duration: 36,
        ease: "none",
        repeat: -1,
      });

      const secondaryTween = gsap.fromTo(
        trackSecondaryRef.current,
        { xPercent: -50 },
        {
          xPercent: 0,
          duration: 42,
          ease: "none",
          repeat: -1,
        }
      );

      // Gentle scroll-velocity response that settles back to calm baseline speed
      const trigger = ScrollTrigger.create({
        trigger: containerRef.current,
        start: "top bottom",
        end: "bottom top",
        onUpdate: (self) => {
          const velocityBoost = Math.min(2.2, Math.abs(self.getVelocity()) / 900);
          gsap.to([primaryTween, secondaryTween], {
            timeScale: 1 + velocityBoost,
            duration: 0.4,
            overwrite: true,
            onComplete: () => {
              gsap.to([primaryTween, secondaryTween], {
                timeScale: 1,
                duration: 0.9,
                ease: "power2.out",
              });
            },
          });
        },
      });

      const el = containerRef.current;
      const pause = () => {
        gsap.to([primaryTween, secondaryTween], { timeScale: 0.25, duration: 0.5 });
      };
      const resume = () => {
        gsap.to([primaryTween, secondaryTween], { timeScale: 1, duration: 0.6 });
      };

      el?.addEventListener("mouseenter", pause);
      el?.addEventListener("mouseleave", resume);

      return () => {
        trigger.kill();
        el?.removeEventListener("mouseenter", pause);
        el?.removeEventListener("mouseleave", resume);
      };
    }, containerRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const renderPrimaryGroup = (hidden: boolean) => (
    <div className="marquee-group" aria-hidden={hidden || undefined}>
      {words.map((word, index) => (
        <React.Fragment key={`${hidden ? "dup" : "orig"}-${index}`}>
          <span
            className={`marquee-word ${index % 2 === 1 ? "marquee-word--italic" : ""}`}
          >
            {word}
          </span>
          <span className="marquee-sep" aria-hidden="true" />
        </React.Fragment>
      ))}
    </div>
  );

  const renderSecondaryGroup = (hidden: boolean) => (
    <div className="marquee-group" aria-hidden={hidden || undefined}>
      {secondaryWords.map((word, index) => (
        <React.Fragment key={`${hidden ? "dup2" : "orig2"}-${index}`}>
          <span className="marquee-word--secondary">{word}</span>
          <span className="marquee-sep" aria-hidden="true" />
        </React.Fragment>
      ))}
    </div>
  );

  return (
    <div
      ref={containerRef}
      className="marquee-band"
      aria-label="Palabras que definen a Hierba Seca"
    >
      <div className="marquee-row">
        <div ref={trackPrimaryRef} className="marquee-track">
          {renderPrimaryGroup(false)}
          {renderPrimaryGroup(true)}
        </div>
      </div>

      <div className="marquee-row">
        <div ref={trackSecondaryRef} className="marquee-track">
          {renderSecondaryGroup(false)}
          {renderSecondaryGroup(true)}
        </div>
      </div>
    </div>
  );
}
