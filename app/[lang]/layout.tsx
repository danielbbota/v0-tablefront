import type { Metadata } from "next"
import { DM_Serif_Display, Lora, Syne } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { notFound } from "next/navigation"
import {
  defaultCurrencyForLocale,
  isLocale,
  locales,
  SITE_URL,
} from "@/lib/i18n/config"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import { ogImageFor, ogLocaleForLocale } from "@/lib/seo"
import { CurrencyProvider } from "@/lib/currency-context"
import { organizationSchema } from "@/lib/structured-data"
import { PrototypePopup } from "@/components/prototype/prototype-popup"
import { ChatWidget } from "@/components/chat/chat-widget"
import { WhatsAppChat } from "@/components/whatsapp/whatsapp-chat"
import "../globals.css"

// Display serif. DM Serif Display keeps Playfair's high-contrast editorial
// feel but sets a conventional ampersand (Playfair's "&" is a swash form).
const dmSerif = DM_Serif_Display({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
})

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  display: "swap",
})

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
})

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>
}): Promise<Metadata> {
  const { lang } = await params
  if (!isLocale(lang)) return {}
  const dict = await getDictionary(lang)

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: dict.meta.home.title,
      template: "%s | TableFront",
    },
    description: dict.meta.home.description,
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48" },
        { url: "/icon.svg", type: "image/svg+xml", sizes: "any" },
        { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      ],
      apple: "/apple-icon.png",
    },
    openGraph: {
      siteName: "TableFront",
      type: "website",
      locale: ogLocaleForLocale[lang],
      images: [ogImageFor(lang)],
    },
    twitter: {
      card: "summary_large_image",
    },
  }
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode
  params: Promise<{ lang: string }>
}>) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const dict = await getDictionary(lang)

  // ProfessionalService with a service area (Algarve in person, PT/CH remote) — matches the Google Business Profile.
  const schema = organizationSchema(lang, dict)

  return (
    <html
      lang={lang}
      data-scroll-behavior="smooth"
      className={`${dmSerif.variable} ${lora.variable} ${syne.variable}`}
    >
      <body className="font-sans antialiased">
        <CurrencyProvider defaultCurrency={defaultCurrencyForLocale[lang]}>{children}</CurrencyProvider>
        <PrototypePopup lang={lang} dict={dict.prototype} business={dict.business.labels} />
        <ChatWidget lang={lang} dict={dict.chat} />
        <WhatsAppChat dict={dict.whatsapp} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
        {process.env.NODE_ENV === "production" && <Analytics />}
      </body>
    </html>
  )
}
