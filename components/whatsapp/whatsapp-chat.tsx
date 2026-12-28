"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import { OPEN_WHATSAPP_EVENT, WhatsAppButton, WhatsAppIcon } from "@/components/whatsapp/whatsapp-button"
import type { Dictionary } from "@/lib/dictionaries/en"

const loadDialog = () => import("@/components/whatsapp/whatsapp-dialog")
const WhatsAppDialog = dynamic(() => loadDialog().then((module) => module.WhatsAppDialog), { ssr: false })

/** Lives once in the layout: the floating button, and the pop-up any WhatsAppButton opens. */
export function WhatsAppChat({ dict }: { dict: Dictionary["whatsapp"] }) {
  const [open, setOpen] = useState(false)
  // Mounted on first use and kept, so a half-written message survives closing.
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const handleOpen = () => {
      setMounted(true)
      setOpen(true)
    }
    window.addEventListener(OPEN_WHATSAPP_EVENT, handleOpen)
    const warmUp = window.setTimeout(() => void loadDialog().catch(() => {}), 3000)
    return () => {
      window.removeEventListener(OPEN_WHATSAPP_EVENT, handleOpen)
      window.clearTimeout(warmUp)
    }
  }, [])

  return (
    <>
      <WhatsAppButton
        label={dict.title}
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full border-2 border-white bg-(--action) text-white shadow-lg transition-transform hover:scale-105 motion-reduce:transition-none md:bottom-6 md:right-6"
      >
        <WhatsAppIcon className="h-7 w-7" />
      </WhatsAppButton>
      {mounted && <WhatsAppDialog open={open} onOpenChange={setOpen} dict={dict} />}
    </>
  )
}
