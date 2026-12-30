/** Server-only: sends chat transcripts to Daniel through Resend (RESEND_API_KEY). */
import { BUSINESS_EMAIL } from "@/lib/structured-data"
import type { ConversationWithMessages } from "@/lib/chat/db"

const FROM = process.env.CHAT_EMAIL_FROM ?? "TableFront Chat <chat@tablesfront.com>"

const time = (value: string) => new Date(value).toISOString().slice(0, 16).replace("T", " ") + " UTC"

export function transcript(conversation: ConversationWithMessages): string {
  const header = [
    `Início: ${time(conversation.started_at)}`,
    `Língua: ${conversation.language}`,
    `Página: ${conversation.start_page}`,
    `Tipo de negócio: ${conversation.business_type ?? "—"}`,
    `Nome do negócio: ${conversation.business_name ?? "—"}`,
    `Email: ${conversation.email ?? "—"}`,
    `Lead: ${conversation.is_lead ? "sim" : "não"}`,
  ].join("\n")

  const messages = conversation.messages
    .map((message) => `[${time(message.created_at).slice(11, 16)}] ${message.role === "user" ? "Visitante" : "Assistente"}: ${message.content}`)
    .join("\n\n")

  return `${header}\n\n${messages}`
}

async function send(subject: string, text: string, replyTo?: string): Promise<void> {
  const key = process.env.RESEND_API_KEY
  if (!key) throw new Error("RESEND_API_KEY is not set")

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: FROM,
      to: [BUSINESS_EMAIL],
      subject,
      text,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  })
  if (!response.ok) throw new Error(`Resend answered ${response.status}: ${await response.text()}`)
}

/** Sent the moment a visitor leaves an email. Replying to it writes to the visitor. */
export async function sendLeadEmail(conversation: ConversationWithMessages) {
  const name = conversation.business_name?.trim() || "(sem nome)"
  await send(`Novo lead do chat: ${name}`, transcript(conversation), conversation.email ?? undefined)
}

/** The full text of one day's conversations, leads first (the caller passes them in that order). */
export async function sendDailyDigest(day: string, conversations: ConversationWithMessages[]) {
  const leads = conversations.filter((conversation) => conversation.is_lead).length
  const separator = `\n\n${"─".repeat(40)}\n\n`
  const body = conversations
    .map((conversation, index) => `Conversa ${index + 1} de ${conversations.length}${conversation.is_lead ? " · LEAD" : ""}\n${transcript(conversation)}`)
    .join(separator)

  await send(
    `Conversas do chat de ${day}: ${conversations.length} (${leads} ${leads === 1 ? "lead" : "leads"})`,
    body,
  )
}
