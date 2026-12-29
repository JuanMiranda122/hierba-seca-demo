export interface ThemeTokens {
  paper: string;
  parchment: string;
  linen: string;
  surfaceCard: string;
  ink: string;
  inkMuted: string;
  olive: string;
  oliveDeep: string;
  terracotta: string;
  brass: string;
  hairline: string;
}

export interface MediaAsset {
  slug: string;
  alt: string;
  width: number;
  height: number;
  mobileWidth: number;
  mobileHeight: number;
  caption: string;
  isReference: boolean;
}

export interface MenuItem {
  id: string;
  name: string;
  category: "entradas" | "cocina" | "cocteleria" | "cava";
  description: string;
  priceCop: number;
  priceFormatted: string;
  badge?: string;
  allergens?: string[];
  pairingNote?: string;
  mediaSlug: string;
  verifiedMention?: boolean;
}

export interface MenuCategory {
  id: "todos" | "entradas" | "cocina" | "cocteleria" | "cava";
  label: string;
  subtitle: string;
}

export interface EditorialChapter {
  numeral: string;
  code: string;
  eyebrow: string;
  title: string;
  lead: string;
  body: string[];
  handwrittenNote: string;
  mediaSlug: string;
}

export interface AgendaEvent {
  id: string;
  dateOffsetDays: number;
  fixedDayLabel: string;
  time: string;
  category: string;
  title: string;
  description: string;
  spotsLabel: string;
  suggestedGuests: number;
}

export interface PrivateEventOption {
  id: string;
  title: string;
  guestsRange: string;
  description: string;
  includes: string[];
}

export interface ReviewItem {
  id: string;
  author: string;
  badge: string;
  rating: number;
  relativeDate: string;
  quoteEs: string;
  originalQuote?: string;
  highlightTag: string;
}

export interface OpeningHourRule {
  label: string;
  daysSchema: string[];
  daysIndex: number[]; // 0=Sunday .. 6=Saturday
  opens: string | null; // "16:00" or null if closed
  closes: string | null; // "24:00" or null if closed
  displayHours: string;
}

export interface DiagnosticPain {
  pain: string;
  solution: string;
  impact: string;
}

export interface RestaurantConfig {
  demoBanner: {
    enabled: boolean;
    label: string;
    sublabel: string;
    diagnosticsTitle: string;
    diagnosticsSubtitle: string;
    pains: DiagnosticPain[];
  };
  brand: {
    name: string;
    subtitle: string;
    cuisineLabel: string;
    seoTitle: string;
    seoDescription: string;
    neighborhood: string;
    city: string;
    country: string;
    countryCode: string;
    address: string;
    postalCode: string;
    coordinates: {
      lat: number;
      lng: number;
    };
    priceRange: string;
    averageTicket: string;
    ratingValue: number;
    reviewCount: number;
    instagramHandle: string;
    instagramUrl: string;
    mapsUrl: string;
    mapsEmbedUrl: string;
    wazeUrl: string;
    whatsappNumber: string;
    phoneDisplay: string;
    reservationUrl: string;
    tagline: string;
  };
  theme: ThemeTokens;
  media: Record<string, MediaAsset>;
  hero: {
    eyebrow: string;
    headlineLine1: string;
    headlineAccent: string;
    headlineLine2: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
    mediaSlug: string;
    locationNote: string;
  };
  marquee: {
    words: string[];
    secondaryWords: string[];
  };
  chapters: EditorialChapter[];
  menu: {
    numeral: string;
    eyebrow: string;
    title: string;
    intro: string;
    footnote: string;
    categories: MenuCategory[];
    items: MenuItem[];
  };
  events: {
    numeral: string;
    eyebrow: string;
    title: string;
    intro: string;
    items: AgendaEvent[];
    privateSectionTitle: string;
    privateSectionLead: string;
    privateOptions: PrivateEventOption[];
  };
  reservation: {
    numeral: string;
    eyebrow: string;
    title: string;
    intro: string;
    zones: { id: string; label: string; note: string }[];
    occasions: string[];
    policyNote: string;
  };
  reviews: {
    numeral: string;
    eyebrow: string;
    title: string;
    intro: string;
    items: ReviewItem[];
  };
  hours: OpeningHourRule[];
  footer: {
    stamps: string[];
    closingQuote: string;
    demoNotice: string;
  };
}
