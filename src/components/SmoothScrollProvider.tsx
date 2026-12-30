"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export interface BookingPrefill {
  mode: "table" | "private";
  isoDate?: string;
  guests?: number;
  occasion?: string;
  eventTitle?: string;
  eventSlug?: string;
  nonce: number;
}

interface ExperienceContextValue {
  prefersReducedMotion: boolean;
  scrollToTarget: (targetId: string) => void;
  subscribeBookingIntent: (
    listener: (intent: BookingPrefill) => void
  ) => () => void;
  triggerBookingIntent: (intent: Omit<BookingPrefill, "nonce">) => void;
}

const ExperienceContext = createContext<ExperienceContextValue>({
  prefersReducedMotion: false,
  scrollToTarget: () => {},
  subscribeBookingIntent: () => () => {},
  triggerBookingIntent: () => {},
});

export function useExperience() {
  return useContext(ExperienceContext);
}

interface SmoothScrollProviderProps {
  children: React.ReactNode;
}

/**
 * Layer 2 Single Motion Clock + Cross-cutting prefers-reduced-motion protection:
 * Couples Lenis inertial scroll and GSAP ScrollTrigger on a single RAF ticker.
 * Reveals are driven with IntersectionObserver + viewport sweep so direct anchor
 * jumps and fast scrolling NEVER leave sections invisible.
 */
export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);
  const bookingListenersRef = useRef<Set<(intent: BookingPrefill) => void>>(
    new Set()
  );
  const revealSweepRef = useRef<() => void>(() => {});

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mq.matches);
    updatePreference();
    mq.addEventListener("change", updatePreference);
    return () => mq.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const revealNodes = Array.from(
      document.querySelectorAll<HTMLElement>(".reveal-up")
    );

    if (prefersReducedMotion) {
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
      ScrollTrigger.getAll().forEach((st) => st.kill());
      gsap.set(".reveal-up, .parallax-media", { clearProps: "all" });
      revealNodes.forEach((node) => {
        node.dataset.revealed = "true";
      });
      revealSweepRef.current = () => {};
      return;
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });
    lenisRef.current = lenis;

    const revealElement = (node: HTMLElement, immediate = false) => {
      if (node.dataset.revealed === "true") return;
      node.dataset.revealed = "true";

      if (immediate) {
        gsap.set(node, { opacity: 1, y: 0, clearProps: "transform,opacity" });
        return;
      }

      gsap.fromTo(
        node,
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          ease: "power2.out",
          clearProps: "transform,opacity",
        }
      );
    };

    const sweepVisibleAndPassed = (immediate = false) => {
      const vh = window.innerHeight || 900;
      revealNodes.forEach((node) => {
        if (node.dataset.revealed === "true") return;
        const rect = node.getBoundingClientRect();
        // Reveal anything inside viewport, near bottom edge, or already scrolled past
        if (rect.top <= vh + 120) {
          revealElement(node, immediate || rect.bottom < 0);
        }
      });
    };

    revealSweepRef.current = () => sweepVisibleAndPassed(false);

    // Prepare only elements currently below the initial fold
    const initialVh = window.innerHeight || 900;
    revealNodes.forEach((node) => {
      const rect = node.getBoundingClientRect();
      if (rect.top <= initialVh + 80) {
        node.dataset.revealed = "true";
      } else {
        gsap.set(node, { opacity: 0, y: 20 });
      }
    });

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealElement(entry.target as HTMLElement, false);
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "120px 0px 120px 0px", threshold: 0.01 }
    );

    revealNodes.forEach((node) => {
      if (node.dataset.revealed !== "true") {
        io.observe(node);
      }
    });

    const onScrollUpdate = () => {
      ScrollTrigger.update();
      sweepVisibleAndPassed(false);
    };

    lenis.on("scroll", onScrollUpdate);
    window.addEventListener("scroll", onScrollUpdate, { passive: true });

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      // Subtle tactile vertical drift on framed editorial photography
      const parallaxNodes = gsap.utils.toArray<HTMLElement>(".parallax-media");
      parallaxNodes.forEach((media) => {
        gsap.fromTo(
          media,
          { yPercent: -2.5 },
          {
            yPercent: 2.5,
            ease: "none",
            scrollTrigger: {
              trigger: media,
              start: "top bottom",
              end: "bottom top",
              scrub: 1,
            },
          }
        );
      });
    });

    const onResize = () => {
      ScrollTrigger.refresh();
      sweepVisibleAndPassed(false);
    };
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      io.disconnect();
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.off("scroll", onScrollUpdate);
      window.removeEventListener("scroll", onScrollUpdate);
      window.removeEventListener("resize", onResize);
      lenis.destroy();
      lenisRef.current = null;
      gsap.set(".reveal-up, .parallax-media", { clearProps: "all" });
    };
  }, [prefersReducedMotion]);

  const scrollToTarget = useCallback(
    (targetId: string) => {
      const cleanId = targetId.replace(/^#/, "");
      const el = document.getElementById(cleanId);
      if (!el) return;

      // Immediately reveal target section elements so no blank gap appears on jump
      el.querySelectorAll<HTMLElement>(".reveal-up").forEach((node) => {
        node.dataset.revealed = "true";
        gsap.set(node, { opacity: 1, y: 0, clearProps: "transform,opacity" });
      });

      if (prefersReducedMotion || !lenisRef.current) {
        el.scrollIntoView({ behavior: "auto", block: "start" });
        revealSweepRef.current();
        return;
      }

      lenisRef.current.scrollTo(el, {
        offset: -84,
        duration: 1.0,
        onComplete: () => {
          revealSweepRef.current();
          ScrollTrigger.refresh();
        },
      });
      window.setTimeout(() => revealSweepRef.current(), 250);
    },
    [prefersReducedMotion]
  );

  const subscribeBookingIntent = useCallback(
    (listener: (intent: BookingPrefill) => void) => {
      bookingListenersRef.current.add(listener);
      return () => {
        bookingListenersRef.current.delete(listener);
      };
    },
    []
  );

  const triggerBookingIntent = useCallback(
    (intent: Omit<BookingPrefill, "nonce">) => {
      const payload: BookingPrefill = {
        ...intent,
        nonce: Date.now(),
      };
      bookingListenersRef.current.forEach((fn) => fn(payload));
      scrollToTarget("reservar");
    },
    [scrollToTarget]
  );

  return (
    <ExperienceContext.Provider
      value={{
        prefersReducedMotion,
        scrollToTarget,
        subscribeBookingIntent,
        triggerBookingIntent,
      }}
    >
      {children}
    </ExperienceContext.Provider>
  );
}
