import type { RestaurantConfig } from "@/types/restaurant";

export function buildRestaurantJsonLd(config: RestaurantConfig) {
  const openingHoursSpecification = config.hours
    .filter((rule) => rule.opens && rule.closes)
    .map((rule) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: rule.daysSchema,
      opens: rule.opens,
      closes: rule.closes,
    }));

  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: config.brand.name,
    description: config.brand.seoDescription,
    servesCuisine: config.brand.cuisineLabel,
    priceRange: config.brand.priceRange,
    acceptsReservations: config.brand.reservationUrl,
    hasMap: config.brand.mapsUrl,
    sameAs: [config.brand.instagramUrl],
    address: {
      "@type": "PostalAddress",
      streetAddress: "Cra. 4 #54-19",
      addressLocality: config.brand.city,
      addressRegion: "Bogotá D.C.",
      postalCode: config.brand.postalCode,
      addressCountry: config.brand.countryCode,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: config.brand.coordinates.lat,
      longitude: config.brand.coordinates.lng,
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: config.brand.ratingValue,
      reviewCount: config.brand.reviewCount,
      bestRating: 5,
    },
    openingHoursSpecification,
  };
}
