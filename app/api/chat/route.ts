import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { locales } from "@/lib/i18n/config"
import { askAssistant, AssistantUnavailableError } from "@/lib/chat/assistant"
import {
  MAX_USER_MESSAGES_PER_CONVERSATION,
  addMessage,
  claimLeadNotification,
  createConversation,
  findConversation,
  listMessages,
  releaseLeadNotification,
  updateDetails,
  withinDailyLimit,
} from "@/lib/chat/db"
import { sendLeadEmail } from "@/lib/chat/email"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 60

const bodySchema = z.object({
  message: z.string().trim().min(1).max(2000),
  lang: z.enum(locales),
  /** Path of the page where the chat was opened; only kept for a new conversation. */
  page: z.string().max(300).optional(),
  conversationId: z.string().uuid().optional(),
  token: z.string().length(64).optional(),
})

const EMAIL = /[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/gi

/** Path only: no domain, query string or fragment, which could carry personal data. */
function cleanPage(page: string | undefined) {
  if (!page || !page.startsWith("/")) return "/"
  return page.split(/[?#]/)[0]!.slice(0, 200)
}

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

export async function POST(request: NextRequest) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return fail("invalid", 400)
  const { message, lang, page, conversationId, token } = parsed.data

  // Only used for the daily counter (hashed, never stored with the conversation).
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"

  try {
    if (!(await withinDailyLimit(address))) return fail("limit", 429)

    let conversation = conversationId && token ? await findConversation(conversationId, token) : null
    let newToken: string | undefined
    if (!conversation) {
      // Unknown or expired conversation: start a new one rather than fail.
      const created = await createConversation(lang, cleanPage(page))
      newToken = created.token
      conversation = (await findConversation(created.id, created.token))!
    }

    const earlier = await listMessages(conversation.id)
    if (earlier.filter((item) => item.role === "user").length >= MAX_USER_MESSAGES_PER_CONVERSATION) {
      return fail("limit", 429)
    }

    await addMessage(conversation.id, "user", message)
    const history = [...earlier, { role: "user" as const, content: message, created_at: new Date().toISOString() }]

    const answer = await askAssistant(history, lang)
    await addMessage(conversation.id, "assistant", answer.reply)

    // An email only counts if the visitor really wrote it.
    const written = history
      .filter((item) => item.role === "user")
      .flatMap((item) => item.content.match(EMAIL) ?? [])
      .map((email) => email.toLowerCase())
    const suggested = answer.email?.trim().toLowerCase()
    const email = (suggested && written.includes(suggested) ? suggested : written.at(-1)) ?? null

    const updated = await updateDetails(conversation.id, {
      businessType: answer.business_type,
      businessName: answer.business_name?.trim().slice(0, 200) || null,
      email,
    })

    if (updated.is_lead && !updated.lead_notified_at && (await claimLeadNotification(conversation.id))) {
      try {
        await sendLeadEmail({ ...updated, messages: await listMessages(conversation.id) })
      } catch (error) {
        // Not sent: leave it unmarked so the next message tries again. The daily digest lists it either way.
        await releaseLeadNotification(conversation.id)
        console.error("[chat] lead email failed", error)
      }
    }

    return NextResponse.json({
      reply: answer.reply,
      conversationId: conversation.id,
      ...(newToken ? { token: newToken } : {}),
    })
  } catch (error) {
    console.error("[chat]", error)
    return fail("unavailable", error instanceof AssistantUnavailableError ? 502 : 500)
  }
}
