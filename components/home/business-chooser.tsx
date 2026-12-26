import type { CSSProperties } from "react"
import Link from "next/link"
import { ArrowRight, BedDouble, Dumbbell, Scissors, ShoppingBag, UtensilsCrossed } from "lucide-react"
import type { Locale } from "@/lib/i18n/config"
import { BUSINESS_PATH, BUSINESS_TYPES, DEMOS_URL, type BusinessType } from "@/lib/business"
import type { Dictionary } from "@/lib/dictionaries/en"

export const BUSINESS_ICONS: Record<BusinessType, typeof BedDouble> = {
  restaurants: UtensilsCrossed,
  stays: BedDouble,
  beauty: Scissors,
  classes: Dumbbell,
  shops: ShoppingBag,
}

/**
 * "What kind of business do you run?" — the fork right under the hero. Each
 * card is one link to that business's page, which explains its website and
 * its own platform (tables, stays, appointments, classes or the online shop).
 * The intro ends with the one homepage link to the live demo sites.
 */
export function BusinessChooser({ lang, dict }: { lang: Locale; dict: Dictionary["business"] }) {
  const { chooser, labels } = dict

  return (
    <section id="business" className="scroll-mt-24 border-t border-border bg-background py-16 md:py-[clamp(2rem,5svh,5rem)]">
      <div className="mx-auto max-w-[1280px] px-6 lg:px-8">
        <div className="reveal">
          <p className="eyebrow">{chooser.eyebrow}</p>
          <h2 className="mt-4 font-serif text-h1 font-medium text-heading text-balance">{chooser.headline}</h2>
          <p className="mt-4 text-body-lg text-muted-foreground">
            {chooser.sub}
          </p>
          <p className="mt-1 text-body-lg [hyphens:manual]">
            <a
              href={DEMOS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="link-brass font-medium text-heading"
            >
              {chooser.demosCta} →
            </a>
          </p>
          <span className="draw-rule mt-5 w-24" aria-hidden />
        </div>

        <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {BUSINESS_TYPES.map((type, index) => {
            const item = chooser.items[type]
            const Icon = BUSINESS_ICONS[type]
            return (
              <li
                key={type}
                className="reveal flex"
                style={{ "--reveal-delay": `${index * 90}ms` } as CSSProperties}
              >
                <Link
                  href={`/${lang}${BUSINESS_PATH[type]}`}
                  className="group flex w-full flex-col rounded-lg border border-border bg-surface px-5 py-5 transition-colors duration-300 hover:border-brass"
                >
                  <Icon className="h-6 w-6 text-primary-deep" strokeWidth={1.5} aria-hidden />
                  <h3 className="mt-3 font-serif text-h3 font-medium text-heading md:[hyphens:manual]">{labels[type]}</h3>
                  <p className="mt-1.5 font-mono text-xs uppercase tracking-[0.12em] text-muted-foreground md:[hyphens:manual]">
                    {item.examples}
                  </p>
                  {/* German and French need word breaks to keep the five cards on one screen */}
                  <p
                    className={`mt-3 text-[0.9375rem] leading-relaxed text-foreground/80 ${lang === "de" || lang === "fr" ? "" : "md:[hyphens:manual]"}`}
                  >{item.body}</p>

                  <div className="mt-auto pt-4">
                    <p className="sr-only">{chooser.platformLabel}</p>
                    <p className="inline-flex items-center gap-2.5 rounded-full border border-brass px-3.5 py-1.5 font-mono text-label uppercase text-heading">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary-deep" aria-hidden />
                      {item.platform}
                    </p>
                    <p className="mt-4 flex items-center gap-2 font-mono text-label uppercase text-primary-deep">
                      {chooser.cta}
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                        aria-hidden
                      />
                    </p>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
