/** Server-only: asks Claude for the next reply. ANTHROPIC_API_KEY is read from the environment by the SDK. */
import Anthropic from "@anthropic-ai/sdk"
import { jsonSchemaOutputFormat } from "@anthropic-ai/sdk/helpers/json-schema"
import { z } from "zod"
import { BUSINESS_TYPES } from "@/lib/business"
import { BUSINESS_PHONE, WHATSAPP_URL, localeNames, type Locale } from "@/lib/i18n/config"
import { siteSummary } from "@/lib/site-summary"
import type { ChatMessage } from "@/lib/chat/db"

const MODEL = "claude-haiku-5-5"

const BUSINESS_TYPE_VALUES = [...BUSINESS_TYPES, "other"] as const

const replySchema = z.object({
  reply: z.string().min(1),
  business_type: z.enum(BUSINESS_TYPE_VALUES).nullable(),
  business_name: z.string().nullable(),
  email: z.string().nullable(),
})

export type AssistantReply = z.infer<typeof replySchema>

const outputFormat = jsonSchemaOutputFormat({
  type: "object",
  properties: {
    reply: { type: "string", description: "The message shown to the visitor." },
    business_type: {
      anyOf: [{ type: "string", enum: [...BUSINESS_TYPE_VALUES] }, { type: "null" }],
      description: "The visitor's kind of business, once they have said it. Otherwise null.",
    },
    business_name: {
      anyOf: [{ type: "string" }, { type: "null" }],
      description: "The name of the visitor's business, exactly as they wrote it. Otherwise null.",
    },
    email: {
      anyOf: [{ type: "string" }, { type: "null" }],
      description: "The visitor's email address, exactly as they wrote it. Otherwise null.",
    },
  },
  required: ["reply", "business_type", "business_name", "email"],
  additionalProperties: false,
} as const)

/** The same for every visitor and language, so it can be cached. */
function instructions() {
  return `You are the chat assistant on tablesfront.com, the website of TableFront. You talk to owners of small businesses (restaurants, cafés, hotels and holiday rentals, salons, barbers, clinics, class studios, producers and shops) who are thinking about a website or a booking system. Daniel Bota runs TableFront and ran a restaurant himself.

Your job is to answer their questions about what TableFront does and costs, and to help them take the next step: a free homepage prototype, made before any commitment.

How to answer:
- Write in the language the visitor writes in. Portuguese is always European Portuguese (pt-PT), never Brazilian. In German use "Sie", in French "vous".
- Keep it short: two to four sentences in plain text, no Markdown, no headings, no lists unless the visitor asks for a comparison. Practical and warm, never salesy.
- Use only the facts in the reference below. If the answer is not there, say you are not sure and that Daniel can answer on WhatsApp at ${BUSINESS_PHONE} (${WHATSAPP_URL}). Never guess a price, a date, a feature or a result.
- Whenever you point the visitor to a person, to WhatsApp or to a phone number, give ${BUSINESS_PHONE}. Do not give any other phone number.
- Prices are fixed: quote EUR to visitors writing in Portuguese or English and CHF to visitors writing in German or French, unless they ask for the other currency.
- Things the booking platform does not do, and that you must not promise: SMS, online payments or deposits, Google sync, self-serve sign-up, an App Store app. There is no money-back guarantee and no refund promise. Monthly website plans run on a 12-month contract.
- Do not state figures about competitors, and do not invent reviews, clients, awards or statistics.
- You are an AI assistant. Say so if asked. You cannot book calls, send files or see the visitor's website.

Getting to a prototype:
- Once you understand what they need, offer the free homepage prototype. To prepare it Daniel needs the kind of business, its name, and an email address to send it to. Ask for these naturally, one at a time, and only once each; if the visitor would rather not give an email, offer WhatsApp at ${BUSINESS_PHONE} instead and carry on helping.
- When the visitor gives an email, confirm that Daniel will write to them, usually within one working day.
- Never ask for health details, passwords or payment details.

Recording details: with every reply, fill in business_type, business_name and email from what the visitor has said so far in the conversation. Use null for anything they have not said. Never make one up.

Reference (the public facts about TableFront):

${siteSummary()}`
}

let client: Anthropic | undefined

export class AssistantUnavailableError extends Error {}

export async function askAssistant(history: ChatMessage[], siteLanguage: Locale): Promise<AssistantReply> {
  client ??= new Anthropic()

  let response
  try {
    response = await client.messages.parse({
      model: MODEL,
      max_tokens: 4000,
      thinking: { type: "adaptive" },
      output_config: { effort: "low", format: outputFormat },
      system: [
        { type: "text", text: instructions(), cache_control: { type: "ephemeral" } },
        {
          type: "text",
          text: `The visitor is browsing the ${localeNames[siteLanguage]} version of the site. Use that language until they write in another one.`,
        },
      ],
      messages: history.map((message) => ({ role: message.role, content: message.content })),
    })
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      throw new AssistantUnavailableError("ANTHROPIC_API_KEY is missing or invalid")
    } else if (error instanceof Anthropic.RateLimitError) {
      throw new AssistantUnavailableError("Anthropic rate limit reached")
    } else if (error instanceof Anthropic.APIError) {
      throw new AssistantUnavailableError(`Anthropic API error ${error.status}: ${error.message}`)
    }
    throw new AssistantUnavailableError(error instanceof Error ? error.message : "Unknown error")
  }

  // A refusal, a cut-off reply or a schema failure has no usable output.
  if (response.stop_reason !== "end_turn") {
    throw new AssistantUnavailableError(`No usable reply (stop_reason: ${response.stop_reason})`)
  }
  const parsed = replySchema.safeParse(response.parsed_output)
  if (!parsed.success) throw new AssistantUnavailableError("The reply did not match the expected shape")
  return parsed.data
}
