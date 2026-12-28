"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import { BUSINESS_TYPES, type BusinessType } from "@/lib/business"
import { formatPrice, type Locale } from "@/lib/i18n/config"
import { useCurrency } from "@/lib/currency-context"
import { MONTHLY_PLANS } from "@/lib/pricing-data"
import { BUSINESS_ICONS } from "@/components/home/business-chooser"
import { PrototypeButton } from "@/components/prototype/prototype-button"
import type { Dictionary } from "@/lib/dictionaries/en"

/** Smoothly tweens toward the target value so the result counts up/down. */
function useTweenedNumber(target: number): number {
  const [display, setDisplay] = useState(target)
  const previous = useRef(target)

  useEffect(() => {
    const from = previous.current
    previous.current = target
    if (from === target) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(target)
      return
    }

    let raf = 0
    const start = performance.now()
    const duration = 450
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(Math.round(from + (target - from) * eased))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target])

  return display
}

/** Share of the track already covered (0–1), read by `.calc-range` in globals.css. */
function sliderFill(value: number, min: number, max: number): CSSProperties {
  return { "--fill": (value - min) / (max - min) } as CSSProperties
}

/**
 * Slider stops from 1 up to `max`: single steps while numbers are small,
 * wider ones as they grow, so a business with 8 customers can be set as
 * exactly as one with 3,000.
 */
function stopsUpTo(max: number): number[] {
  const stops: number[] = []
  for (let n = 1; n <= max; n += n < 20 ? 1 : n < 100 ? 5 : n < 1000 ? 50 : 250) stops.push(n)
  return stops
}

/**
 * Where each business type starts and how far its sliders go. The starting
 * values are examples to play with, not statistics; every value must be one
 * of the stops above.
 */
const PRESETS: Record<BusinessType, { volume: number; volumeMax: number; value: number; valueMax: number }> = {
  restaurants: { volume: 900, volumeMax: 6000, value: 45, valueMax: 200 },
  stays: { volume: 40, volumeMax: 1000, value: 300, valueMax: 3000 },
  beauty: { volume: 200, volumeMax: 2000, value: 35, valueMax: 500 },
  classes: { volume: 80, volumeMax: 1000, value: 50, valueMax: 500 },
  shops: { volume: 150, volumeMax: 6000, value: 40, valueMax: 1000 },
}

/** Two ways to look at the same business: customers lost to a weak website, or commission paid to platforms. */
const MODES = ["lost", "commissions"] as const
type Mode = (typeof MODES)[number]

/** Platforms that charge the business a commission, named so visitors recognise their own case. */
const PLATFORMS: Partial<Record<BusinessType, string>> = {
  restaurants: "TheFork, Uber Eats",
  stays: "Booking.com, Airbnb",
  beauty: "Treatwell",
  shops: "Etsy, Amazon",
}

const NUMBER_LOCALE: Record<Locale, string> = { en: "en-GB", de: "de-CH", pt: "pt-PT", fr: "fr-CH" }

/** Whole people, except below ten: there one decimal keeps small businesses from rounding to zero. */
const roundPeople = (n: number) => (n < 10 ? Math.round(n * 10) / 10 : Math.round(n))

/**
 * Revenue-leak estimator, the section right after the four pains. No
 * invented statistics: the visitor's own numbers run through two clearly
 * labelled, adjustable assumptions. The business type sets the wording, the
 * starting values and the reach of the sliders. A second mode adds up the
 * commission paid to platforms. On a business page the type is given and the
 * picker disappears.
 */
export function Calculator({
  lang,
  dict,
  business,
}: {
  lang: Locale
  dict: Dictionary["calculator"]
  business?: BusinessType
}) {
  const { currency } = useCurrency()
  const [type, setType] = useState<BusinessType>(business ?? "restaurants")
  // Until the visitor picks a type, the pop-up still asks for it.
  const [picked, setPicked] = useState(Boolean(business))
  // Our example values never travel with a request, only numbers the visitor set.
  const [touched, setTouched] = useState(false)
  // Stays live with platform commissions, so their page opens on them.
  const [mode, setMode] = useState<Mode>(business === "stays" ? "commissions" : "lost")
  const [covers, setCovers] = useState(PRESETS[type].volume)
  const [ticket, setTicket] = useState(PRESETS[type].value)
  const [pctCheck, setPctCheck] = useState(70)
  const [pctLost, setPctLost] = useState(10)
  const [pctShare, setPctShare] = useState(30)
  const [pctRate, setPctRate] = useState(15)

  const copy = dict.types[type]
  const volumeStops = stopsUpTo(PRESETS[type].volumeMax)
  const valueStops = stopsUpTo(PRESETS[type].valueMax)
  const number = (n: number) => n.toLocaleString(NUMBER_LOCALE[lang])
  const unit = (n: number) => (n === 1 ? copy.unitOne : copy.unitMany)

  const change = (set: (value: number) => void, value: number) => {
    set(value)
    setTouched(true)
  }

  const pickType = (next: BusinessType) => {
    setType(next)
    setPicked(true)
    setCovers(PRESETS[next].volume)
    setTicket(PRESETS[next].value)
    // Back to example values: nothing of the visitor's own is left to send.
    setTouched(false)
  }

  // Chain the rounding step by step so every figure shown in the breakdown
  // multiplies out to the headline number.
  const guestsWhoCheck = roundPeople(covers * (pctCheck / 100))
  const guestsLost = roundPeople(guestsWhoCheck * (pctLost / 100))
  const monthlyLeak = Math.round(guestsLost * ticket)

  const planPrice = Math.min(...MONTHLY_PLANS.filter((plan) => plan.minTermMonths).map((plan) => plan.price[currency]))
  const payback = Math.ceil(planPrice / ticket)
  const monthlyCommission = Math.round((covers * ticket * pctShare * pctRate) / 10000)
  const commissions = mode === "commissions"
  const monthly = commissions ? monthlyCommission : monthlyLeak
  const tweenedMonthly = useTweenedNumber(monthly)
  const yearly = tweenedMonthly * 12
  const resultLabel = commissions ? dict.commissions.resultLabel : dict.resultLabel
  const platforms = PLATFORMS[type]
  const summary = [
    `${copy.volumeLabel}: ${number(covers)}`,
    `${copy.valueLabel}: ${formatPrice(ticket, currency, lang)}`,
    ...(commissions
      ? [`${dict.commissions.shareLabel}: ${pctShare}%`, `${dict.commissions.rateLabel}: ${pctRate}%`]
      : []),
    `${resultLabel}: ${formatPrice(monthly, currency, lang)}`,
  ]

  return (
    <section id="calculator" className={`scroll-mt-24 ${business ? "border-t border-border " : ""}bg-background py-16 md:py-[clamp(3rem,8svh,5rem)]`}>
      <div className="mx-auto max-w-[1280px] px-6 lg:px-8">
        <div className="reveal flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between xl:gap-10">
          <div className="max-w-4xl">
            <p className="eyebrow">{dict.eyebrow}</p>
            <h2 className="mt-4 font-serif text-h1 font-medium text-heading text-balance">
              {commissions ? dict.commissions.headline : dict.headline}
            </h2>
            <p className="mt-4 text-body-lg text-muted-foreground">
              {commissions
                ? dict.commissions.sub.replace("{examples}", platforms ? ` (${platforms})` : "")
                : dict.sub}
            </p>
          </div>
          <fieldset className="shrink-0">
            <legend className="sr-only">{dict.modeLabel}</legend>
            <div className="grid grid-cols-2 rounded-full border border-border-strong bg-surface p-1 sm:inline-grid">
              {MODES.map((option) => (
                <label
                  key={option}
                  className="flex min-h-11 cursor-pointer items-center justify-center rounded-full px-3 text-center text-sm leading-tight text-heading transition-colors has-checked:bg-primary-deep has-checked:text-background has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary-deep sm:px-5"
                >
                  <input
                    type="radio"
                    name="calc-mode"
                    value={option}
                    checked={mode === option}
                    onChange={() => setMode(option)}
                    className="sr-only"
                  />
                  {dict.modes[option]}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="reveal mt-10 grid gap-10 rounded-lg border border-border bg-surface p-8 md:grid-cols-2 md:gap-14 md:p-10">
          <div className="space-y-7">
            {!business && (
              <fieldset>
                <legend className="sr-only">{dict.typeLabel}</legend>
                <div className="grid grid-cols-6 gap-2 lg:grid-cols-5">
                  {BUSINESS_TYPES.map((option, index) => {
                    const Icon = BUSINESS_ICONS[option]
                    return (
                      <label
                        key={option}
                        className={`${index < 2 ? "col-span-3" : "col-span-2"} flex min-h-14 min-w-0 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border border-border-strong px-0.5 py-2 text-center text-heading transition-colors hover:border-primary-deep has-checked:border-primary-deep has-checked:bg-background has-checked:text-primary-deep has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary-deep lg:col-span-1`}
                      >
                        <input
                          type="radio"
                          name="calc-type"
                          value={option}
                          checked={type === option}
                          onChange={() => pickType(option)}
                          className="sr-only"
                        />
                        <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden />
                        <span className="text-xs leading-tight [hyphens:none]">
                          {dict.types[option].tab}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            )}

            <div>
              <div className="flex items-baseline justify-between gap-4">
                <label htmlFor="calc-covers" className="font-mono text-label uppercase text-heading">
                  {copy.volumeLabel}
                </label>
                <span className="shrink-0 whitespace-nowrap font-serif text-h3 text-heading tabular-nums">{number(covers)}</span>
              </div>
              <input
                id="calc-covers"
                type="range"
                min={0}
                max={volumeStops.length - 1}
                step={1}
                value={volumeStops.indexOf(covers)}
                aria-valuetext={number(covers)}
                onChange={(e) => change(setCovers, volumeStops[Number(e.target.value)])}
                style={sliderFill(volumeStops.indexOf(covers), 0, volumeStops.length - 1)}
                className="calc-range mt-2 w-full accent-(--primary-deep)"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-4">
                <label htmlFor="calc-ticket" className="font-mono text-label uppercase text-heading">
                  {copy.valueLabel}
                </label>
                <span className="shrink-0 whitespace-nowrap font-serif text-h3 text-heading tabular-nums">
                  {formatPrice(ticket, currency, lang)}
                </span>
              </div>
              <input
                id="calc-ticket"
                type="range"
                min={0}
                max={valueStops.length - 1}
                step={1}
                value={valueStops.indexOf(ticket)}
                aria-valuetext={formatPrice(ticket, currency, lang)}
                onChange={(e) => change(setTicket, valueStops[Number(e.target.value)])}
                style={sliderFill(valueStops.indexOf(ticket), 0, valueStops.length - 1)}
                className="calc-range mt-2 w-full accent-(--primary-deep)"
              />
            </div>

            {mode === "commissions" ? (
              <div className="grid gap-7 sm:grid-cols-2 sm:gap-8">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <label htmlFor="calc-share" className="font-mono text-label uppercase text-heading">
                      {dict.commissions.shareLabel}
                    </label>
                    <span className="font-serif text-h3 text-heading tabular-nums">{pctShare}%</span>
                  </div>
                  <input
                    id="calc-share"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={pctShare}
                    aria-valuetext={`${pctShare}%`}
                    onChange={(e) => change(setPctShare, Number(e.target.value))}
                    style={sliderFill(pctShare, 0, 100)}
                    className="calc-range mt-2 w-full accent-(--primary-deep)"
                  />
                </div>
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <label htmlFor="calc-rate" className="font-mono text-label uppercase text-heading">
                      {dict.commissions.rateLabel}
                    </label>
                    <span className="font-serif text-h3 text-heading tabular-nums">{pctRate}%</span>
                  </div>
                  <input
                    id="calc-rate"
                    type="range"
                    min={0}
                    max={50}
                    step={1}
                    value={pctRate}
                    aria-valuetext={`${pctRate}%`}
                    onChange={(e) => change(setPctRate, Number(e.target.value))}
                    style={sliderFill(pctRate, 0, 50)}
                    className="calc-range mt-2 w-full accent-(--primary-deep)"
                  />
                </div>
              </div>
            ) : (
              <details className="group">
                <summary className="cursor-pointer list-none font-mono text-label uppercase text-primary-deep">
                  <span className="link-brass">{dict.assumptionsToggle}</span>
                  <span className="ml-2 inline-block transition-transform group-open:rotate-180" aria-hidden>
                    ▾
                  </span>
                </summary>
                <div className="mt-6 space-y-7">
                  {/* Plain-language walkthrough — updates live with the sliders */}
                  <div className="rounded-lg border border-border bg-background p-5 md:p-6">
                    <p className="font-mono text-label uppercase text-primary-deep">{dict.explainTitle}</p>
                    <ol className="mt-4 space-y-2.5">
                      <li className="text-sm leading-relaxed text-muted-foreground">
                        <strong className="font-medium text-heading tabular-nums">{number(covers)}</strong>{" "}
                        {dict.explainStep1.replace("{unit}", unit(covers))}
                      </li>
                      <li className="text-sm leading-relaxed text-muted-foreground">
                        <span className="text-brass" aria-hidden>
                          ↓{" "}
                        </span>
                        <strong className="font-medium text-heading tabular-nums">
                          {number(guestsWhoCheck)}
                        </strong>{" "}
                        <span className="tabular-nums">({pctCheck}%)</span> {dict.explainStep2}
                      </li>
                      <li className="text-sm leading-relaxed text-muted-foreground">
                        <span className="text-brass" aria-hidden>
                          ↓{" "}
                        </span>
                        <strong className="font-medium text-heading tabular-nums">
                          {number(guestsLost)}
                        </strong>{" "}
                        <span className="tabular-nums">({pctLost}%)</span> {dict.explainStep3}
                      </li>
                      <li className="mt-1 border-t border-border pt-3 text-sm leading-relaxed text-foreground/80">
                        <strong className="font-serif text-subheading font-medium text-primary-deep tabular-nums">
                          {formatPrice(monthlyLeak, currency, lang)}
                        </strong>{" "}
                        {dict.explainStep4}
                        <span className="mt-1 block text-xs text-muted-foreground tabular-nums">
                          {dict.explainBreakdown
                            .replace("{lost}", number(guestsLost))
                            .replace("{unit}", unit(guestsLost))
                            .replace("{ticket}", formatPrice(ticket, currency, lang))}
                        </span>
                      </li>
                    </ol>
                  </div>
  
                  <div>
                    <div className="flex items-baseline justify-between gap-4">
                      <label htmlFor="calc-check" className="text-sm text-foreground/80">
                        {dict.assumption1Label}
                      </label>
                      <span className="font-mono text-sm text-heading tabular-nums">{pctCheck}%</span>
                    </div>
                    <input
                      id="calc-check"
                      type="range"
                      min={10}
                      max={100}
                      step={5}
                      value={pctCheck}
                      onChange={(e) => change(setPctCheck, Number(e.target.value))}
                      style={sliderFill(pctCheck, 10, 100)}
                      className="calc-range mt-2 w-full accent-(--primary-deep)"
                    />
                  </div>
                  <div>
                    <div className="flex items-baseline justify-between gap-4">
                      <label htmlFor="calc-lost" className="text-sm text-foreground/80">
                        {dict.assumption2Label}
                      </label>
                      <span className="font-mono text-sm text-heading tabular-nums">{pctLost}%</span>
                    </div>
                    <input
                      id="calc-lost"
                      type="range"
                      min={1}
                      max={30}
                      step={1}
                      value={pctLost}
                      onChange={(e) => change(setPctLost, Number(e.target.value))}
                      style={sliderFill(pctLost, 1, 30)}
                      className="calc-range mt-2 w-full accent-(--primary-deep)"
                    />
                  </div>
                </div>
              </details>
            )}
          </div>

          <div className="flex flex-col justify-center border-t border-border pt-10 md:border-l md:border-t-0 md:pl-14 md:pt-0">
            <p className="font-mono text-label uppercase text-muted-foreground">{resultLabel}</p>
            <p
              className="mt-4 font-serif text-display font-medium text-primary tabular-nums"
              aria-live="polite"
            >
              {formatPrice(tweenedMonthly, currency, lang)}
            </p>
            <p className="mt-3 text-body-lg text-muted-foreground">
              {dict.perYearPrefix}{" "}
              <strong className="font-medium text-heading">{formatPrice(yearly, currency, lang)}</strong>{" "}
              {dict.perYearSuffix}
            </p>
            <p className="mt-5 max-w-lg border-l-2 border-brass pl-4 text-foreground/80">
              {commissions
                ? dict.commissions.saving.replace("{amount}", formatPrice(monthlyCommission * 6, currency, lang))
                : dict.payback
                    .replace("{price}", formatPrice(planPrice, currency, lang))
                    .replace("{count}", number(payback))
                    .replace("{unit}", unit(payback))}
            </p>
            <p className="mt-4 max-w-lg text-xs italic text-muted-foreground">
              {commissions
                ? dict.commissions.note
                    .replace("{count}", number(covers))
                    .replace("{unit}", unit(covers))
                    .replace("{share}", `${pctShare}%`)
                    .replace("{value}", formatPrice(ticket, currency, lang))
                    .replace("{rate}", `${pctRate}%`)
                : dict.disclaimer}
            </p>
            <div className="mt-6">
              <PrototypeButton
                lang={lang}
                business={picked ? type : undefined}
                calculator={touched ? summary : undefined}
                className="btn btn-primary"
              >
                {dict.cta}
              </PrototypeButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
