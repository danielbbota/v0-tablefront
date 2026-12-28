"use client"

import { useRef, useState, type ReactNode } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { X } from "lucide-react"
import { WhatsAppIcon } from "@/components/whatsapp/whatsapp-button"
import { BUSINESS_TYPES, type BusinessType } from "@/lib/business"
import { WHATSAPP_URL } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/dictionaries/en"

const TOPICS = ["website", "redesign", "bookings", "shop", "question"] as const
type Topic = (typeof TOPICS)[number]

function Chip({
  type,
  name,
  checked,
  onChange,
  children,
}: {
  type: "radio" | "checkbox"
  name: string
  checked: boolean
  onChange: () => void
  children: ReactNode
}) {
  return (
    <label className="inline-flex min-h-10 cursor-pointer items-center rounded-full border border-border-strong px-3.5 text-sm text-heading transition-colors hover:border-(--action) has-checked:border-(--action) has-checked:bg-(--action) has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--action)">
      <input type={type} name={name} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  )
}

/**
 * A few taps that write the visitor's first WhatsApp message. Everything is
 * optional and the message is shown as it grows; nothing leaves the page until
 * they press the button, which opens WhatsApp with the text ready to send.
 */
export function WhatsAppDialog({
  open,
  onOpenChange,
  dict,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  dict: Dictionary["whatsapp"]
}) {
  const [name, setName] = useState("")
  const [business, setBusiness] = useState<BusinessType | "other">()
  const [topics, setTopics] = useState<Topic[]>([])
  const opener = useRef<HTMLElement | null>(null)
  const title = useRef<HTMLHeadingElement>(null)

  const text = dict.message
  const message = [
    text.hello,
    name.trim() && text.name.replace("{name}", () => name.trim()),
    business && text.business[business],
    topics.length > 0 &&
      text.topics.replace(
        "{topics}",
        TOPICS.filter((topic) => topics.includes(topic))
          .map((topic) => text.topic[topic])
          .join(", "),
      ),
    text.close,
  ]
    .filter(Boolean)
    .join(" ")

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="prototype-overlay fixed inset-0 z-[60] bg-espresso/60" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            // Focus the heading, not the name field: no keyboard jumps up on phones.
            event.preventDefault()
            opener.current = document.activeElement as HTMLElement | null
            title.current?.focus()
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            opener.current?.focus({ preventScroll: true })
          }}
          className="prototype-sheet fixed inset-x-0 bottom-0 z-[60] max-h-[92dvh] overflow-y-auto rounded-t-2xl bg-background sm:inset-0 sm:m-auto sm:h-fit sm:w-full sm:max-w-lg sm:rounded-lg"
        >
          <div className="flex items-center gap-3 bg-(--action) py-4 pl-6 pr-4 text-white">
            <WhatsAppIcon className="h-8 w-8 shrink-0" />
            <div className="min-w-0 flex-1">
              <Dialog.Title ref={title} tabIndex={-1} className="font-serif text-h3 leading-tight focus:outline-none">
                {dict.title}
              </Dialog.Title>
              <p className="mt-0.5 text-sm">{dict.sub}</p>
            </div>
            <Dialog.Close
              aria-label={dict.dismiss}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/15"
            >
              <X className="h-5 w-5" aria-hidden />
            </Dialog.Close>
          </div>

          <div className="space-y-4 px-6 pt-5">
            <div>
              <label htmlFor="whatsapp-name" className="text-sm font-medium text-heading">
                {dict.nameLabel}
              </label>
              <input
                id="whatsapp-name"
                type="text"
                autoComplete="name"
                maxLength={60}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-border-strong bg-background px-4 py-2.5 text-base text-foreground"
              />
            </div>

            <fieldset>
              <legend className="text-sm font-medium text-heading">{dict.businessLabel}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {([...BUSINESS_TYPES, "other"] as const).map((type) => (
                  <Chip
                    key={type}
                    type="radio"
                    name="whatsapp-business"
                    checked={business === type}
                    onChange={() => setBusiness(type)}
                  >
                    {dict.business[type]}
                  </Chip>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-sm font-medium text-heading">{dict.topicLabel}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {TOPICS.map((topic) => (
                  <Chip
                    key={topic}
                    type="checkbox"
                    name="whatsapp-topic"
                    checked={topics.includes(topic)}
                    onChange={() =>
                      setTopics((current) =>
                        current.includes(topic) ? current.filter((item) => item !== topic) : [...current, topic],
                      )
                    }
                  >
                    {dict.topics[topic]}
                  </Chip>
                ))}
              </div>
            </fieldset>

            <div className="rounded-lg bg-surface p-4">
              <p className="text-xs text-muted-foreground">{dict.previewLabel}</p>
              <p
                data-message
                className="ml-6 mt-2 break-words rounded-lg rounded-tr-none bg-[#FBE0CF] px-3.5 py-2.5 text-[0.9375rem] leading-relaxed text-heading"
              >
                {message}
              </p>
            </div>

            {/* Always in view, however long the form gets on a small screen. */}
            <div className="sticky bottom-0 -mx-6 border-t border-border bg-background px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
              <a
                href={`${WHATSAPP_URL}?text=${encodeURIComponent(message)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onOpenChange(false)}
                className="btn w-full gap-2.5 bg-(--action) text-white hover:bg-(--action-hover)"
              >
                <WhatsAppIcon className="h-5 w-5" />
                {dict.send}
              </a>
              <p className="mt-2.5 text-center text-xs text-muted-foreground">{dict.hint}</p>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
