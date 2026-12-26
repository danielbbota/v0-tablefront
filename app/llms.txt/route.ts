import { CALENDLY_URL, INSTAGRAM_URL, SITE_URL, WHATSAPP_URL } from "@/lib/i18n/config"
import { ONE_TIME_PLANS, MONTHLY_PLANS, type PlanData } from "@/lib/pricing-data"
import { BUSINESS_PATH } from "@/lib/business"
import { BUSINESS_EMAIL, GOOGLE_MAPS_URL } from "@/lib/structured-data"
import en from "@/lib/dictionaries/en"

/**
 * /llms.txt — a plain-language summary for AI assistants (llmstxt.org).
 * Prices and plan names are read from the same data as the site, so this file
 * cannot drift. Keep every claim in line with CLAUDE.md: only say what the
 * booking platform really does.
 */
export const dynamic = "force-static"

function price(plan: PlanData) {
  const suffix = plan.monthly ? "/month" : " one-time"
  const term = plan.minTermMonths ? `, ${plan.minTermMonths}-month contract` : ""
  return `€${plan.price.EUR} / CHF ${plan.price.CHF}${suffix}${term}`
}

function planLine(plan: PlanData) {
  const item = en.plans.items[plan.id]
  return `- **${item.label}** — ${price(plan)}. ${item.tagline} Includes: ${item.features.join("; ")}.`
}

export function GET() {
  const body = `# TableFront

> TableFront builds websites for businesses that sell directly to customers — restaurants, bars and cafés, hotels and holiday rentals, salons, barbers and clinics, studios with group classes, and small producers and shops. Every site is built around one clear action (reserve, order, book or buy), goes live in 7 days from the materials received, and comes with a free homepage prototype before any commitment. Office in Quarteira, Algarve, Portugal; meets clients in person by appointment only, and works remotely across Portugal and Switzerland. Sites in Portuguese (pt-PT), English, German and French.

## What we do

- [Restaurants, bars & cafés](${SITE_URL}/en${BUSINESS_PATH.restaurants}): website plus commission-free table reservations — booking widget on the restaurant's own site, confirmation and day-before reminder emails, a day view, a floor-plan editor and a live floor map for the team, and an owner-edited online menu.
- [Hotels, guesthouses & holiday rentals](${SITE_URL}/en${BUSINESS_PATH.stays}): website plus direct stay bookings — calendar per unit, seasonal prices, minimum stay, cleaning fee, and iCal calendar sync with Airbnb, Booking.com and Vrbo (dates only, not instant).
- [Salons, barbers & clinics](${SITE_URL}/en${BUSINESS_PATH.beauty}): website plus online appointments — service, then professional, then time; a day calendar per professional. No health or patient data is collected on our forms.
- [Pilates, yoga, dance & martial arts studios](${SITE_URL}/en${BUSINESS_PATH.classes}): website plus class sign-up — weekly timetable, automatic waiting list, fixed weekly places, attendance and monthly-fee tracking.
- [Producers & shops](${SITE_URL}/en${BUSINESS_PATH.shops}): brand website with an online store (product pages, checkout, shipping).
- Custom booking applications: for businesses with special needs we also develop bespoke booking apps and software, quoted individually.

The booking platform has no per-booking commission, no guest accounts, and is set up by us. It does not send SMS and does not take online payments or deposits.

## Prices (public, fixed per market)

One-time builds (the client owns the site):
${ONE_TIME_PLANS.map(planLine).join("\n")}

Monthly partnerships (we host and maintain):
${MONTHLY_PLANS.map(planLine).join("\n")}

Content changes are quoted as small updates on every plan. There is no money-back guarantee. Full details: ${SITE_URL}/en/pricing

## How it works

1. Free homepage prototype, before any commitment — request it at ${SITE_URL}/en#free-prototype
2. Free 15–30 minute call to agree the scope: ${CALENDLY_URL}
3. Design and build — live on day 7 from the materials received
4. Handover with team training and 30 days of support

## Contact

- Website: ${SITE_URL} (also in Portuguese: ${SITE_URL}/pt, German: ${SITE_URL}/de, French: ${SITE_URL}/fr)
- Email: ${BUSINESS_EMAIL}
- Book a call: ${CALENDLY_URL}
- WhatsApp: ${WHATSAPP_URL}
- Instagram: ${INSTAGRAM_URL}
- Office (by appointment only): Rua do Nascente, Edifício Pico, Loja 12, 8125-202 Quarteira, Portugal — ${GOOGLE_MAPS_URL}
- In person across the Algarve: Quarteira, Vilamoura, Loulé, Faro, Albufeira, Olhão, Tavira, Portimão, Lagoa, Lagos
`

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  })
}
