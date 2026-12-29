import React from "react";
import configData from "@/data/restaurant.config.json";
import type { RestaurantConfig } from "@/types/restaurant";
import { getBogotaTodayIso } from "@/lib/calendarUtils";
import { SmoothScrollProvider } from "@/components/SmoothScrollProvider";
import { DemoProtectionBar } from "@/components/DemoProtectionBar";
import { NavigationHeader } from "@/components/NavigationHeader";
import { HeroSection } from "@/components/HeroSection";
import { WordMarquee } from "@/components/WordMarquee";
import { StoryChapters } from "@/components/StoryChapters";
import { InteractiveMenu } from "@/components/InteractiveMenu";
import { EventsAgenda } from "@/components/EventsAgenda";
import { ReservationCalendarSection } from "@/components/ReservationCalendarSection";
import { ReviewsAndLocation } from "@/components/ReviewsAndLocation";
import { EditorialFooter } from "@/components/EditorialFooter";

const config = configData as RestaurantConfig;

export default function HomePage() {
  const initialTodayIso = getBogotaTodayIso();

  return (
    <SmoothScrollProvider>
      <DemoProtectionBar demoBanner={config.demoBanner} />
      <NavigationHeader brand={config.brand} />

      <main id="contenido-principal">
        <HeroSection config={config} />

        <WordMarquee
          words={config.marquee.words}
          secondaryWords={config.marquee.secondaryWords}
        />

        <StoryChapters chapters={config.chapters} media={config.media} />

        <InteractiveMenu menu={config.menu} media={config.media} />

        <EventsAgenda
          events={config.events}
          initialTodayIso={initialTodayIso}
        />

        <ReservationCalendarSection
          config={config}
          initialTodayIso={initialTodayIso}
        />

        <ReviewsAndLocation config={config} />
      </main>

      <EditorialFooter config={config} />
    </SmoothScrollProvider>
  );
}
