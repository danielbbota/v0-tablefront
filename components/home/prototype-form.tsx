"use client"

import { useState } from "react"
import { PrototypeFields, PrototypeSuccess } from "@/components/prototype/prototype-fields"
import { WhatsAppButton, WhatsAppIcon } from "@/components/whatsapp/whatsapp-button"
import type { Locale } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/dictionaries/en"

/** The homepage's closing section: the same request as the pop-up, in the page. */
export function PrototypeForm({ lang, dict, whatsapp }: {
  lang: Locale
  dict: Dictionary["prototype"]
  whatsapp: Dictionary["whatsapp"]
}) {
  const [sent, setSent] = useState(false)

  return (
    <section id="free-prototype" className="scroll-mt-24 bg-surface py-16 md:py-[clamp(3rem,8svh,5rem)]">
      <div className="mx-auto max-w-[1280px] px-6 lg:px-8">
        <div className="reveal mx-auto grid max-w-5xl gap-10 rounded-lg border border-border bg-background p-8 md:grid-cols-2 md:gap-14 md:p-10">
          <div>
            <p className="eyebrow">{dict.eyebrow}</p>
            <h2 className="mt-5 font-serif text-h2 font-medium text-heading text-balance">{dict.headline}</h2>
            <p className="mt-5 leading-relaxed text-muted-foreground">{dict.sub}</p>
            <div className="mt-8 border-t border-border pt-6">
              <p className="font-medium text-heading">{whatsapp.ask}</p>
              <WhatsAppButton className="mt-3 inline-flex min-h-11 items-center gap-2.5 rounded-full border border-primary-deep px-5 text-sm font-medium text-primary-deep transition-colors hover:bg-primary-deep hover:text-white">
                <WhatsAppIcon className="h-5 w-5" />
                {whatsapp.cta}
              </WhatsAppButton>
            </div>
          </div>

          <div className="flex flex-col justify-center">
            {sent ? (
              <div className="rounded-lg bg-surface p-8">
                <p className="font-serif text-h3 font-medium text-heading">{dict.successTitle}</p>
                <PrototypeSuccess dict={dict} />
              </div>
            ) : (
              <PrototypeFields idPrefix="section" lang={lang} dict={dict} onSent={() => setSent(true)} />
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
