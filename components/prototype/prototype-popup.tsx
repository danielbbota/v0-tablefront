"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import { OPEN_PROTOTYPE_EVENT, type PrototypeRequest } from "@/components/prototype/prototype-button"
import type { BusinessType } from "@/lib/business"
import type { Locale } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/dictionaries/en"

const loadDialog = () => import("@/components/prototype/prototype-dialog")
const PrototypeDialog = dynamic(() => loadDialog().then((module) => module.PrototypeDialog), { ssr: false })

/** Lives once in the layout and waits for any PrototypeButton on the page. */
export function PrototypePopup({
  lang,
  dict,
  business,
}: {
  lang: Locale
  dict: Dictionary["prototype"]
  business: Record<BusinessType, string>
}) {
  const [open, setOpen] = useState(false)
  // A new id per opening gives every visit a fresh form.
  const [request, setRequest] = useState<(PrototypeRequest & { id: number }) | null>(null)

  useEffect(() => {
    const handleOpen = (event: Event) => {
      const detail = (event as CustomEvent<PrototypeRequest>).detail
      setRequest((previous) => ({ ...detail, id: (previous?.id ?? 0) + 1 }))
      setOpen(true)
    }
    window.addEventListener(OPEN_PROTOTYPE_EVENT, handleOpen)
    // Fetch the dialog's code once the page has settled, so the first press is instant.
    const warmUp = window.setTimeout(() => void loadDialog().catch(() => {}), 2500)
    return () => {
      window.removeEventListener(OPEN_PROTOTYPE_EVENT, handleOpen)
      window.clearTimeout(warmUp)
    }
  }, [])

  if (!request) return null
  return (
    <PrototypeDialog
      key={request.id}
      open={open}
      onOpenChange={setOpen}
      request={request}
      lang={lang}
      dict={dict}
      businessLabels={business}
    />
  )
}
