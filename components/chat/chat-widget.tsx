"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import * as Dialog from "@radix-ui/react-dialog"
import { MessageCircle, Send, X } from "lucide-react"
import { WhatsAppIcon } from "@/components/whatsapp/whatsapp-button"
import { WHATSAPP_URL, type Locale } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/dictionaries/en"

interface Message {
  role: "user" | "assistant"
  content: string
}

interface Saved {
  conversationId?: string
  token?: string
  messages: Message[]
}

const STORAGE_KEY = "tablefront:chat"

/**
 * The AI assistant: a floating button above the WhatsApp one, and its panel.
 * The conversation is kept by the server (see app/api/chat); the browser only
 * holds its id and a secret, for this tab, so a reload does not lose the thread.
 */
export function ChatWidget({ lang, dict }: { lang: Locale; dict: Dictionary["chat"] }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState<Saved>({ messages: [] })
  const [draft, setDraft] = useState("")
  const [pending, setPending] = useState(false)
  const [problem, setProblem] = useState<"error" | "limit">()
  const end = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    try {
      const stored = window.sessionStorage.getItem(STORAGE_KEY)
      if (stored) setSaved(JSON.parse(stored) as Saved)
    } catch {
      // Private mode or a damaged entry: start fresh.
    }
  }, [])

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" })
  }, [saved.messages.length, pending, open, problem])

  function keep(next: Saved) {
    setSaved(next)
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Storage unavailable: the conversation still works until the page reloads.
    }
  }

  async function send(event: FormEvent) {
    event.preventDefault()
    const message = draft.trim()
    if (!message || pending) return

    const withQuestion: Saved = { ...saved, messages: [...saved.messages, { role: "user", content: message }] }
    keep(withQuestion)
    setDraft("")
    setProblem(undefined)
    setPending(true)

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          lang,
          page: pathname,
          conversationId: saved.conversationId,
          token: saved.token,
        }),
      })
      if (response.status === 429) {
        setProblem("limit")
        return
      }
      if (!response.ok) throw new Error(String(response.status))
      const data = (await response.json()) as { reply: string; conversationId: string; token?: string }
      keep({
        conversationId: data.conversationId,
        token: data.token ?? saved.token,
        messages: [...withQuestion.messages, { role: "assistant", content: data.reply }],
      })
    } catch {
      setProblem("error")
    } finally {
      setPending(false)
      input.current?.focus()
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        aria-label={dict.open}
        className="fixed bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.25rem)] right-4 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full border-2 border-white bg-espresso text-white shadow-lg transition-transform hover:scale-105 motion-reduce:transition-none md:bottom-[5.75rem] md:right-6"
      >
        <MessageCircle className="h-7 w-7" aria-hidden />
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="prototype-overlay fixed inset-0 z-[60] bg-espresso/60 sm:bg-espresso/20" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            // On phones, do not raise the keyboard before the visitor has read the notice.
            if (window.matchMedia("(pointer: coarse)").matches) event.preventDefault()
          }}
          className="prototype-sheet fixed inset-x-0 bottom-0 z-[60] flex h-[88dvh] flex-col overflow-hidden rounded-t-2xl bg-background shadow-xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[min(40rem,calc(100dvh-3rem))] sm:w-[24rem] sm:rounded-lg"
        >
          <div className="flex shrink-0 items-center gap-3 bg-espresso py-3 pl-5 pr-3 text-white">
            <MessageCircle className="h-7 w-7 shrink-0" aria-hidden />
            <div className="min-w-0 flex-1">
              <Dialog.Title className="font-serif text-xl leading-tight">{dict.title}</Dialog.Title>
              <p className="mt-0.5 text-sm">{dict.sub}</p>
            </div>
            <Dialog.Close
              aria-label={dict.dismiss}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/15"
            >
              <X className="h-5 w-5" aria-hidden />
            </Dialog.Close>
          </div>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
            <p className="rounded-lg border border-border-strong bg-surface px-3.5 py-3 text-sm leading-relaxed text-foreground">
              {dict.notice}{" "}
              <Link href={`/${lang}/legal`} target="_blank" className="font-medium underline underline-offset-2">
                {dict.privacyLink}
              </Link>
            </p>

            <Bubble role="assistant" label={dict.assistant}>
              {dict.greeting}
            </Bubble>
            {saved.messages.map((message, index) => (
              <Bubble key={index} role={message.role} label={message.role === "user" ? dict.you : dict.assistant}>
                {message.content}
              </Bubble>
            ))}
            {pending && <p className="text-sm text-muted-foreground">{dict.thinking}</p>}
            {problem && (
              <p role="alert" className="rounded-lg bg-surface px-3.5 py-3 text-sm leading-relaxed text-heading">
                {dict[problem]}
              </p>
            )}
            <div ref={end} />
          </div>

          <div className="shrink-0 border-t border-border bg-background px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
            <form onSubmit={send} className="flex items-end gap-2">
              <label htmlFor="chat-message" className="sr-only">
                {dict.inputLabel}
              </label>
              <textarea
                id="chat-message"
                ref={input}
                rows={2}
                maxLength={2000}
                value={draft}
                placeholder={dict.placeholder}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault()
                    event.currentTarget.form?.requestSubmit()
                  }
                }}
                className="min-w-0 flex-1 resize-none rounded-lg border border-border-strong bg-background px-3.5 py-2.5 text-base text-foreground"
              />
              <button
                type="submit"
                disabled={pending || !draft.trim()}
                aria-label={dict.send}
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-(--action) text-white hover:bg-(--action-hover) disabled:opacity-50"
              >
                <Send className="h-5 w-5" aria-hidden />
              </button>
            </form>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-border-strong text-sm font-medium text-heading hover:border-(--action)"
            >
              <WhatsAppIcon className="h-4 w-4" />
              {dict.whatsapp}
            </a>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function Bubble({ role, label, children }: { role: Message["role"]; label: string; children: string }) {
  const mine = role === "user"
  return (
    <div className={mine ? "flex justify-end" : "flex justify-start"}>
      <p
        className={`max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3.5 py-2.5 text-[0.9375rem] leading-relaxed ${
          mine ? "rounded-br-none bg-[#FBE0CF] text-heading" : "rounded-bl-none bg-surface text-foreground"
        }`}
      >
        <span className="sr-only">{label}: </span>
        {children}
      </p>
    </div>
  )
}
