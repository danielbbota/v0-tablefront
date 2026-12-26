import type { Metadata } from "next"
import type { ReactNode } from "react"
import { notFound } from "next/navigation"
import { isLocale, SITE_URL } from "@/lib/i18n/config"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import { languageAlternates, openGraphFor } from "@/lib/seo"
import { BUSINESS_PATH, BUSINESS_PLANS, demoUrls, type BusinessType } from "@/lib/business"
import type { BusinessDict } from "@/lib/dictionaries/business.en"
import { Navigation } from "@/components/site/navigation"
import { Footer } from "@/components/site/footer"
import { Calculator } from "@/components/home/calculator"
import { RevealInit } from "@/components/site/reveal-init"
import {
  ExitSection,
  GetSection,
  OwnSection,
  PageHeader,
  PlatformSection,
  SetupSection,
  SiteSection,
} from "@/components/business/sections"
import { AppointmentsIllustration, ClassesIllustration, ShopIllustration, StaysIllustration } from "@/components/business/illustrations"

/** The business pages that share this template. Restaurants has its own page (video + interactive tour). */
export type TemplateBusiness = keyof BusinessDict["pages"]

type Params = Promise<{ lang: string }>

export async function businessMetadata(type: TemplateBusiness, params: Params): Promise<Metadata> {
  const { lang } = await params
  if (!isLocale(lang)) return {}
  const dict = await getDictionary(lang)
  const { title, description } = dict.business.pages[type].meta
  const path = BUSINESS_PATH[type]

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/${lang}${path}`, languages: languageAlternates(path) },
    openGraph: openGraphFor(lang, path, title, description),
  }
}

function illustrationFor(type: TemplateBusiness, pages: BusinessDict["pages"]): ReactNode {
  if (type === "stays") return <StaysIllustration mock={pages.stays.mock} />
  if (type === "beauty") return <AppointmentsIllustration mock={pages.beauty.mock} />
  if (type === "classes") return <ClassesIllustration mock={pages.classes.mock} />
  return <ShopIllustration mock={pages.shops.mock} />
}

/**
 * One business, one page, always in the same order: who it is for, what the
 * website does, the platform that comes with it (stays, appointments, classes or
 * the online shop), why direct, the calculator set to this business, how to get it, good to know.
 */
export async function BusinessPage({ type, params }: { type: TemplateBusiness; params: Params }) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const dict = await getDictionary(lang)
  const { common, labels, pages } = dict.business
  const t = pages[type]
  const planIds = BUSINESS_PLANS[type]

  return (
    <>
      <RevealInit />
      <Navigation lang={lang} dict={dict.nav} business={labels} />
      <main className="bg-background">
        <PageHeader
          lang={lang}
          business={type}
          eyebrow={t.eyebrow}
          headline1={t.headline1}
          headline2={t.headline2}
          sub={t.sub}
          strip={t.strip}
          primaryLabel={dict.prototype.forBusiness[type]}
          secondary={{ href: `/${lang}/pricing`, label: common.exitPricing }}
          login={type === "shops" ? undefined : { hint: common.loginHint, cta: common.loginCta }}
          demos={demoLinks(type, lang, dict.business.demos)}
        />
        <SiteSection eyebrow={common.siteEyebrow} headline={t.site.headline} items={t.site.items} />
        <PlatformSection
          eyebrow={t.platform.eyebrow}
          headline={t.platform.headline}
          sub={t.platform.sub}
          features={t.platform.features}
          featuresEyebrow={common.featuresEyebrow}
          illustration={illustrationFor(type, pages)}
        />
        <OwnSection eyebrow={t.own.eyebrow} headline={t.own.headline} points={t.own.points} />
        <Calculator lang={lang} dict={dict.calculator} business={type} />
        <GetSection
          lang={lang}
          eyebrow={common.getEyebrow}
          headline={t.get.headline}
          plans={t.get.plans.map((plan, index) => ({ ...plan, planId: planIds[index]! }))}
          labels={common}
        />
        <SetupSection eyebrow={t.setup.eyebrow} items={t.setup.items} />
        <ExitSection
          lang={lang}
          current={type}
          title={t.exitTitle}
          sub={t.exitSub}
          ctaLabel={common.exitPrototype}
          pricingLabel={common.exitPricing}
          otherTitle={common.otherTitle}
          businessLabels={labels}
        />
      </main>
      <Footer lang={lang} dict={dict.footer} business={labels} />
    </>
  )
}

/** The demo sites for a business, paired with their labels from the dictionary. */
export function demoLinks(type: BusinessType, lang: string, demos: BusinessDict["demos"]) {
  const copy = (demos as Partial<Record<BusinessType, { hint: string; links: string[] }>>)[type]
  if (!copy) return undefined
  const urls = demoUrls(type, lang)
  return { hint: copy.hint, links: copy.links.map((label, index) => ({ label, href: urls[index]! })) }
}
