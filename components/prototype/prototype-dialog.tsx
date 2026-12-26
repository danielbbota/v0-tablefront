"use client"

import { useRef, useState } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { ArrowLeft, BedDouble, CalendarDays, Ellipsis, Scissors, ShoppingBag, Utensils, X } from "lucide-react"
import type { PrototypeRequest } from "@/components/prototype/prototype-button"
import { PrototypeFields, PrototypeSuccess } from "@/components/prototype/prototype-fields"
import { BUSINESS_TYPES, type BusinessType } from "@/lib/business"
import type { Locale } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/dictionaries/en"

const ICONS = {
  restaurants: Utensils,
  stays: BedDouble,
  beauty: Scissors,
  classes: CalendarDays,
  shops: ShoppingBag,
  other: Ellipsis,
}

/**
 * The free-prototype pop-up. Step 1 asks the kind of business in one tap (and
 * is skipped where the page already tells us), step 2 asks for three fields.
 * On phones it is a sheet that rises from the bottom edge.
 */
export function PrototypeDialog({
  open,
  onOpenChange,
  request,
  lang,
  dict,
  businessLabels,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  request: PrototypeRequest
  lang: Locale
  dict: Dictionary["prototype"]
  businessLabels: Record<BusinessType, string>
}) {
  const [business, setBusiness] = useState<BusinessType | "other" | undefined>(request.business)
  const [sent, setSent] = useState(false)
  const opener = useRef<HTMLElement | null>(null)
  const title = useRef<HTMLHeadingElement>(null)

  const labels = { ...businessLabels, other: dict.other }
  const skipsFirstStep = Boolean(request.business)
  const heading = sent ? dict.successTitle : business ? dict.stepTwoTitle : dict.stepOneTitle

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="prototype-overlay fixed inset-0 z-[60] bg-espresso/60" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            // Focus the heading, not the first field: no keyboard jumps up on phones.
            event.preventDefault()
            opener.current = document.activeElement as HTMLElement | null
            title.current?.focus()
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            opener.current?.focus({ preventScroll: true })
          }}
          className="prototype-sheet fixed inset-x-0 bottom-0 z-[60] max-h-[92dvh] overflow-y-auto rounded-t-2xl bg-background p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:inset-0 sm:m-auto sm:h-fit sm:w-full sm:max-w-md sm:rounded-lg sm:p-8"
        >
          <div className="flex min-h-11 items-center justify-between gap-4">
            {sent || skipsFirstStep ? (
              <p className="eyebrow">{dict.eyebrow}</p>
            ) : business ? (
              <button
                type="button"
                onClick={() => {
                  setBusiness(undefined)
                  title.current?.focus()
                }}
                className="eyebrow inline-flex min-h-11 items-center gap-2"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                {dict.back}
              </button>
            ) : (
              <p className="eyebrow">{dict.eyebrow}</p>
            )}
            <Dialog.Close
              aria-label={dict.close}
              className="-mr-2.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-heading hover:bg-surface"
            >
              <X className="h-5 w-5" aria-hidden />
            </Dialog.Close>
          </div>

          <Dialog.Title
            ref={title}
            tabIndex={-1}
            className="mt-2 font-serif text-h2 font-medium text-heading text-balance focus:outline-none"
          >
            {heading}
          </Dialog.Title>

          {sent ? (
            <PrototypeSuccess dict={dict} />
          ) : business ? (
            <>
              <p className="mt-2 text-sm text-muted-foreground">
                {labels[business]}
                {request.plan && ` · ${request.plan}`}
              </p>
              <PrototypeFields
                idPrefix="popup"
                lang={lang}
                dict={dict}
                business={business}
                plan={request.plan}
                calculator={request.calculator}
                onSent={() => {
                  setSent(true)
                  title.current?.focus()
                }}
                className="mt-5"
              />
            </>
          ) : (
            <>
              <p className="mt-2 text-sm text-muted-foreground">{dict.stepOneSub}</p>
              <ul className="mt-5 space-y-2">
                {([...BUSINESS_TYPES, "other"] as const).map((type) => {
                  const Icon = ICONS[type]
                  return (
                    <li key={type}>
                      <button
                        type="button"
                        onClick={() => {
                          setBusiness(type)
                          title.current?.focus()
                        }}
                        className="flex min-h-12 w-full items-center gap-3 rounded-lg border border-border-strong px-4 py-2.5 text-left text-heading transition-colors hover:border-primary-deep hover:bg-surface"
                      >
                        <Icon className="h-5 w-5 shrink-0 text-primary-deep" strokeWidth={1.75} aria-hidden />
                        {labels[type]}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
