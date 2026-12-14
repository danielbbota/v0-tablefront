import type { PlanId } from "@/lib/pricing-data"

/**
 * The five kinds of business we build for. Each has its own page, reached
 * from the chooser on the homepage, the "For your business" menu and the
 * footer. Four of them come with their own booking platform (tables, stays,
 * appointments, group classes); shops get an online store instead.
 */
export const BUSINESS_TYPES = ["restaurants", "stays", "beauty", "classes", "shops"] as const

/** The businesses that run on a booking platform, in the order the pricing page lists them. */
export const PLATFORM_BUSINESSES = ["restaurants", "stays", "beauty", "classes"] as const satisfies readonly BusinessType[]

export type BusinessType = (typeof BUSINESS_TYPES)[number]

/** Route segment after the locale — same in every language, like /pricing. */
export const BUSINESS_PATH: Record<BusinessType, string> = {
  restaurants: "/restaurants",
  stays: "/stays",
  beauty: "/health-beauty",
  classes: "/classes",
  shops: "/shops",
}

/**
 * Live demo sites (separate repo `tablefront-demos`): fictional businesses
 * running the real widget on demo accounts, so a test booking shows up in a
 * dashboard and sends the real confirmation email. Portuguese and English
 * only; German and French visitors get the English one.
 */
/** The index of the demo sites (Portuguese only). */
export const DEMOS_URL = "https://tablefront-demos.vercel.app"

const DEMO_PATHS: Partial<Record<BusinessType, string[]>> = {
  restaurants: ["/restaurante"],
  stays: ["/hotel"],
  beauty: ["/beleza"],
  classes: ["/pilates"],
}

export function demoUrls(type: BusinessType, lang: string): string[] {
  return (DEMO_PATHS[type] ?? []).map((path) => `${DEMOS_URL}${path}${lang === "pt" ? "" : "/en"}`)
}

/**
 * The plans offered on each business page, recommended one first. The four
 * booking businesses get the platform inside Monthly Professional or on its
 * own; shops buy the store build.
 */
export const BUSINESS_PLANS: Record<BusinessType, PlanId[]> = {
  restaurants: ["mensalProfissional", "reservas"],
  stays: ["mensalProfissional", "reservas"],
  beauty: ["mensalProfissional", "reservas"],
  classes: ["mensalProfissional", "reservas"],
  shops: ["loja"],
}
