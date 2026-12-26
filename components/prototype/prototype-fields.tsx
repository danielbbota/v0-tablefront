"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import type { BusinessType } from "@/lib/business"
import { CALENDLY_URL, type Locale } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/dictionaries/en"

const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit"
// Public-by-design Web3Forms key — "Contact Form" (daniel@tablesfront.com).
const WEB3FORMS_KEY = "071e4b20-394e-4551-9710-01b07e91e7f3"

const FIELDS = ["website_or_name", "name", "contact"] as const
type Field = (typeof FIELDS)[number]

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const isPhone = (value: string) => /^[+\d\s().\/-]+$/.test(value) && value.replace(/\D/g, "").length >= 9

/**
 * The three fields of a prototype request, shared by the pop-up and the
 * section at the end of the homepage. Contact takes a phone number or an
 * email, whichever the visitor prefers.
 */
export function PrototypeFields({
  idPrefix,
  lang,
  dict,
  business,
  plan,
  calculator,
  onSent,
  className = "",
}: {
  idPrefix: string
  lang: Locale
  dict: Dictionary["prototype"]
  business?: BusinessType | "other"
  plan?: string
  calculator?: string[]
  onSent: () => void
  className?: string
}) {
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle")
  const [invalid, setInvalid] = useState<Field[]>([])

  const copy: Record<Field, { label: string; placeholder?: string; error: string; autoComplete: string }> = {
    website_or_name: {
      label: dict.siteLabel,
      placeholder: dict.sitePlaceholder,
      error: dict.siteError,
      autoComplete: "organization",
    },
    name: { label: dict.nameLabel, error: dict.nameError, autoComplete: "name" },
    contact: {
      label: dict.contactLabel,
      placeholder: dict.contactPlaceholder,
      error: dict.contactError,
      autoComplete: "on",
    },
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === "sending") return
    const form = event.currentTarget
    const data = new FormData(form)
    if (data.get("botcheck")) return // honeypot

    const value = (field: Field) => String(data.get(field) ?? "").trim()
    const contact = value("contact")
    const isEmail = EMAIL.test(contact)
    const problems = FIELDS.filter((field) =>
      field === "contact" ? !isEmail && !isPhone(contact) : !value(field),
    )
    setInvalid(problems)
    if (problems[0]) {
      form.querySelector<HTMLInputElement>(`[name="${problems[0]}"]`)?.focus()
      return
    }

    setStatus("sending")
    try {
      const response = await fetch(WEB3FORMS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: `Free prototype request — ${value("website_or_name")}`,
          from_name: "TableFront website",
          name: value("name"),
          website_or_name: value("website_or_name"),
          // Web3Forms uses `email` as the reply-to address.
          ...(isEmail ? { email: contact } : { phone: contact }),
          ...(business && { business_type: business }),
          ...(plan && { plan }),
          ...(calculator && data.get("send_calculator") && { calculator: calculator.join("\n") }),
          page_language: lang,
          page: window.location.pathname,
        }),
      })
      const result = await response.json()
      if (!result.success) throw new Error("Web3Forms rejected the request")
      onSent()
    } catch {
      setStatus("error")
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={`space-y-4 ${className}`}>
      <input type="checkbox" name="botcheck" tabIndex={-1} className="hidden" aria-hidden="true" />

      {FIELDS.map((field) => {
        const id = `${idPrefix}-${field}`
        const hasError = invalid.includes(field)
        return (
          <div key={field}>
            <label htmlFor={id} className="text-sm font-medium text-heading">
              {copy[field].label}
            </label>
            <input
              id={id}
              name={field}
              type="text"
              required
              autoComplete={copy[field].autoComplete}
              autoCapitalize={field === "name" ? "words" : "none"}
              placeholder={copy[field].placeholder}
              aria-invalid={hasError || undefined}
              aria-describedby={hasError ? `${id}-error` : undefined}
              onChange={() => hasError && setInvalid((current) => current.filter((item) => item !== field))}
              className={`mt-1.5 w-full rounded-lg border bg-background px-4 py-3 text-base text-foreground placeholder:text-muted-foreground ${
                hasError ? "border-destructive" : "border-border-strong"
              }`}
            />
            {hasError && (
              <p id={`${id}-error`} className="mt-1 text-sm text-destructive">
                {copy[field].error}
              </p>
            )}
          </div>
        )
      })}

      {calculator && (
        <label className="flex cursor-pointer items-start gap-3 rounded-lg bg-surface p-3 text-sm">
          <input
            type="checkbox"
            name="send_calculator"
            defaultChecked
            className="mt-0.5 h-5 w-5 shrink-0 accent-(--primary-deep)"
          />
          <span>
            <span className="font-medium text-heading">{dict.sendCalculator}</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{calculator.join(" · ")}</span>
          </span>
        </label>
      )}

      <button type="submit" aria-disabled={status === "sending"} className="btn btn-primary w-full aria-disabled:opacity-60">
        {status === "sending" ? dict.sending : dict.submit}
      </button>

      {status === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {dict.errorBody}{" "}
          <a href={CALENDLY_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            {dict.callLink}
          </a>
        </p>
      )}

      <p className="text-xs leading-relaxed text-muted-foreground">
        {dict.privacyNote}{" "}
        <Link href={`/${lang}/legal`} target="_blank" className="underline underline-offset-2">
          {dict.privacyLink}
        </Link>
      </p>
    </form>
  )
}

/** What happens next, plus the call for those who would rather talk now. */
export function PrototypeSuccess({ dict }: { dict: Dictionary["prototype"] }) {
  return (
    <div role="status" className="mt-3">
      <p className="leading-relaxed text-foreground/80">{dict.successBody}</p>
      <p className="mt-5 border-t border-border pt-5 text-sm text-muted-foreground">
        {dict.callHint}{" "}
        <a
          href={CALENDLY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-primary-deep underline underline-offset-2"
        >
          {dict.callLink.charAt(0).toUpperCase() + dict.callLink.slice(1)}
        </a>
      </p>
    </div>
  )
}
