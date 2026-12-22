import { CALENDLY_URL, INSTAGRAM_URL, SITE_URL, defaultCurrencyForLocale, type Locale } from "@/lib/i18n/config"
import { PLANS } from "@/lib/pricing-data"
import type { Dictionary } from "@/lib/dictionaries/en"

/**
 * Public contact details. Keep these identical to the Google Business Profile
 * (name, phone, website) — search engines and AI assistants cross-check them.
 */
export const BUSINESS_EMAIL = "daniel@tablesfront.com"
export const BUSINESS_PHONE = "+41 79 637 91 14"

/** Office in Quarteira (by appointment only) — same address as the Google Business Profile. */
export const OFFICE_ADDRESS = {
  "@type": "PostalAddress",
  streetAddress: "Rua do Nascente, Edifício Pico, Loja 12",
  postalCode: "8125-202",
  addressLocality: "Quarteira",
  addressRegion: "Faro",
  addressCountry: "PT",
}

/** The Google Business Profile (Maps place card). */
export const GOOGLE_MAPS_URL = "https://maps.google.com/?cid=10290617381442387934"

/**
 * Where we meet clients: the office in Quarteira (by appointment only) plus
 * the same ten Algarve areas as the Google Business Profile, then the two
 * markets we sell to remotely.
 */
const ALGARVE_AREAS = [
  "Quarteira",
  "Vilamoura",
  "Loulé",
  "Faro",
  "Albufeira",
  "Olhão",
  "Tavira",
  "Portimão",
  "Lagoa",
  "Lagos",
]

const areaServed = [
  ...ALGARVE_AREAS.map((name) => ({ "@type": "City", name, containedInPlace: { "@type": "Country", name: "Portugal" } })),
  { "@type": "Country", name: "Portugal" },
  { "@type": "Country", name: "Switzerland" },
]

/**
 * ProfessionalService (a LocalBusiness, so it pairs with the Business Profile)
 * with the public price list as an offer catalog. Prices come from
 * `lib/pricing-data.ts`, so the schema can never drift from the site.
 */
export function organizationSchema(lang: Locale, dict: Dictionary) {
  const currency = defaultCurrencyForLocale[lang]

  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": `${SITE_URL}/#organization`,
    name: "TableFront",
    url: `${SITE_URL}/${lang}`,
    logo: `${SITE_URL}/logo-wordmark.png`,
    image: `${SITE_URL}/og-${lang}.jpg`,
    description: dict.meta.home.description,
    slogan: "Websites that turn visitors into customers.",
    founder: { "@type": "Person", name: "Daniel Bota" },
    email: BUSINESS_EMAIL,
    telephone: BUSINESS_PHONE,
    priceRange: "€€",
    address: OFFICE_ADDRESS,
    hasMap: GOOGLE_MAPS_URL,
    knowsLanguage: ["pt-PT", "en", "de", "fr"],
    areaServed,
    sameAs: [INSTAGRAM_URL, GOOGLE_MAPS_URL],
    potentialAction: {
      "@type": "ReserveAction",
      name: "Book a free call",
      target: CALENDLY_URL,
    },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: dict.plans.eyebrow,
      itemListElement: PLANS.map((plan) => ({
        "@type": "Offer",
        name: dict.plans.items[plan.id].label,
        description: dict.plans.items[plan.id].tagline,
        url: `${SITE_URL}/${lang}/pricing`,
        priceSpecification: plan.monthly
          ? {
              "@type": "UnitPriceSpecification",
              price: plan.price[currency],
              priceCurrency: currency,
              unitCode: "MON",
              referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: "MON" },
            }
          : { "@type": "PriceSpecification", price: plan.price[currency], priceCurrency: currency },
      })),
    },
  }
}
