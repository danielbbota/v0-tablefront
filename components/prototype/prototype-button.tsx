"use client"

import type { ReactNode } from "react"
import type { BusinessType } from "@/lib/business"
import type { Locale } from "@/lib/i18n/config"

export const OPEN_PROTOTYPE_EVENT = "tablefront:open-prototype"

export type PrototypeRequest = {
  /** Known on the business pages, so the pop-up skips its first step. */
  business?: BusinessType
  /** Name of the plan whose button was pressed on the pricing page. */
  plan?: string
  /** The visitor's own figures from the calculator, one "label: value" per line. */
  calculator?: string[]
}

/**
 * The site's main call to action: opens the free-prototype pop-up. It is a
 * real link to the form at the end of the homepage, so it still works before
 * the page has hydrated, without JavaScript, or opened in a new tab.
 */
export function PrototypeButton({
  lang,
  business,
  plan,
  calculator,
  className,
  onOpen,
  children,
}: PrototypeRequest & { lang: Locale; className?: string; onOpen?: () => void; children: ReactNode }) {
  return (
    <a
      href={`/${lang}#free-prototype`}
      aria-haspopup="dialog"
      className={className}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        // Safari does not focus a pressed link; the pop-up returns focus here when it closes.
        event.currentTarget.focus({ preventScroll: true })
        onOpen?.()
        window.dispatchEvent(new CustomEvent<PrototypeRequest>(OPEN_PROTOTYPE_EVENT, { detail: { business, plan, calculator } }))
      }}
    >
      {children}
    </a>
  )
}
