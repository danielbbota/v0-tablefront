export const locales = ["en", "de", "pt", "fr"] as const

export type Locale = (typeof locales)[number]

export const defaultLocale: Locale = "en"

export const localeNames: Record<Locale, string> = {
  en: "English",
  de: "Deutsch",
  pt: "Português",
  fr: "Français",
}

export type Currency = "CHF" | "EUR"

export const currencies: Currency[] = ["CHF", "EUR"]

/** Fixed per-market defaults — currency follows language unless the user overrides it. */
export const defaultCurrencyForLocale: Record<Locale, Currency> = {
  en: "EUR",
  de: "CHF",
  pt: "EUR",
  fr: "CHF",
}

export const SITE_URL = "https://www.tablesfront.com"

export const BUSINESS_PHONE = "+41 79 637 91 14"
/** Daniel's WhatsApp chat; same number as the business phone. */
export const WHATSAPP_URL = `https://wa.me/${BUSINESS_PHONE.replace(/\D/g, "")}`
export const CALENDLY_URL = "https://calendly.com/daniel-tablesfront/30min"

export const INSTAGRAM_HANDLE = "@tablesfront"
export const INSTAGRAM_URL = "https://www.instagram.com/tablesfront/"

/**
 * The reservations dashboard (separate app). Clients sign in here.
 * Intended home is app.tablesfront.com, but that subdomain has no DNS record
 * yet (needs a CNAME to cname.vercel-dns.com in Google Cloud DNS). Until it
 * does, link to the Vercel URL that is actually live.
 */
export const APP_URL = "https://tablefront-reservations.vercel.app"
export const APP_LOGIN_URL = `${APP_URL}/login`

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value)
}

// Deterministic formatting (Intl differs between Node and browsers, which
// breaks hydration). Separators follow each market's convention.
const priceFormat: Record<Locale, { sep: string; pattern: Record<Currency, string> }> = {
  en: { sep: ",", pattern: { CHF: "CHF {n}", EUR: "€{n}" } },
  de: { sep: "’", pattern: { CHF: "CHF {n}", EUR: "€ {n}" } },
  pt: { sep: ".", pattern: { CHF: "{n} CHF", EUR: "{n} €" } },
  fr: { sep: " ", pattern: { CHF: "CHF {n}", EUR: "{n} €" } },
}

export function formatPrice(amount: number, currency: Currency, locale: Locale): string {
  const { sep, pattern } = priceFormat[locale]
  const grouped = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, sep)
  return pattern[currency].replace("{n}", grouped)
}
