/**
 * Server-only storage for the chat assistant (Neon, through DATABASE_URL).
 * Never import this from a client component: DATABASE_URL must not reach the browser.
 */
import { createHash, randomBytes } from "node:crypto"
import { neon, type NeonQueryFunction } from "@neondatabase/serverless"
import { CHAT_SCHEMA } from "@/lib/chat/schema"

export const RETENTION_DAYS = 90
export const MAX_USER_MESSAGES_PER_CONVERSATION = 40
export const MAX_MESSAGES_PER_VISITOR_PER_DAY = 80

export type ChatRole = "user" | "assistant"

export interface ChatMessage {
  role: ChatRole
  content: string
  created_at: string
}

export interface ChatConversation {
  id: string
  started_at: string
  language: string
  start_page: string
  business_type: string | null
  business_name: string | null
  email: string | null
  is_lead: boolean
  lead_notified_at: string | null
}

export interface ConversationWithMessages extends ChatConversation {
  messages: ChatMessage[]
}

let client: NeonQueryFunction<false, false> | undefined
let schemaReady: Promise<void> | undefined

function sql() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL is not set")
  client ??= neon(url)
  return client
}

/** Creates the tables on the first request after a cold start (all statements are idempotent). */
async function ensureSchema() {
  schemaReady ??= (async () => {
    const statements = CHAT_SCHEMA
      .replace(/^\s*--.*$/gm, "")
      .split(";")
      .map((statement) => statement.trim())
      .filter(Boolean)
    for (const statement of statements) await sql().query(statement)
  })().catch((error) => {
    schemaReady = undefined
    throw error
  })
  return schemaReady
}

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex")

export async function createConversation(language: string, startPage: string) {
  await ensureSchema()
  const token = randomBytes(32).toString("hex")
  const rows = await sql()`
    insert into chat_conversations (token_hash, language, start_page)
    values (${sha256(token)}, ${language}, ${startPage})
    returning id`
  return { id: rows[0]!.id as string, token }
}

const CONVERSATION_COLUMNS =
  "id, started_at, language, start_page, business_type, business_name, email, is_lead, lead_notified_at"

/** The conversation, only if the browser's token matches. */
export async function findConversation(id: string, token: string): Promise<ChatConversation | null> {
  await ensureSchema()
  const rows = await sql().query(
    `select ${CONVERSATION_COLUMNS} from chat_conversations where id = $1 and token_hash = $2`,
    [id, sha256(token)],
  )
  return (rows[0] as ChatConversation | undefined) ?? null
}

export async function addMessage(conversationId: string, role: ChatRole, content: string) {
  await sql()`insert into chat_messages (conversation_id, role, content) values (${conversationId}, ${role}, ${content})`
  await sql()`update chat_conversations set last_message_at = now() where id = ${conversationId}`
}

export async function listMessages(conversationId: string): Promise<ChatMessage[]> {
  const rows = await sql()`
    select role, content, created_at from chat_messages where conversation_id = ${conversationId} order by id`
  return rows as ChatMessage[]
}

/** Fills in what the visitor has told us; a value already stored is only replaced by a new one. */
export async function updateDetails(
  conversationId: string,
  details: { businessType?: string | null; businessName?: string | null; email?: string | null },
): Promise<ChatConversation> {
  const rows = await sql().query(
    `update chat_conversations set
       business_type = coalesce($2, business_type),
       business_name = coalesce($3, business_name),
       email = coalesce($4, email),
       is_lead = is_lead or $4 is not null
     where id = $1
     returning ${CONVERSATION_COLUMNS}`,
    [conversationId, details.businessType ?? null, details.businessName ?? null, details.email ?? null],
  )
  return rows[0] as ChatConversation
}

/** Marks the lead email as sent. Returns false if another request got there first. */
export async function claimLeadNotification(conversationId: string): Promise<boolean> {
  const rows = await sql()`
    update chat_conversations set lead_notified_at = now()
    where id = ${conversationId} and lead_notified_at is null
    returning id`
  return rows.length > 0
}

export async function releaseLeadNotification(conversationId: string) {
  await sql()`update chat_conversations set lead_notified_at = null where id = ${conversationId}`
}

/**
 * Counts one message against today's allowance for this visitor. The key is a
 * salted hash that changes daily, kept apart from the conversations.
 */
export async function withinDailyLimit(visitorAddress: string): Promise<boolean> {
  await ensureSchema()
  const day = new Date().toISOString().slice(0, 10)
  const salt = process.env.CRON_SECRET ?? process.env.DATABASE_URL ?? ""
  const key = sha256(`${salt}:${day}:${visitorAddress}`)
  const rows = await sql()`
    insert into chat_rate_limits (key_hash, day, count) values (${key}, ${day}, 1)
    on conflict (key_hash, day) do update set count = chat_rate_limits.count + 1
    returning count`
  return (rows[0]!.count as number) <= MAX_MESSAGES_PER_VISITOR_PER_DAY
}

/** Every conversation started on the given UTC day (YYYY-MM-DD), leads first, with all its messages. */
export async function conversationsStartedOn(day: string): Promise<ConversationWithMessages[]> {
  await ensureSchema()
  const conversations = (await sql().query(
    `select ${CONVERSATION_COLUMNS} from chat_conversations
     where started_at >= $1::date and started_at < $1::date + 1
       and exists (select 1 from chat_messages m where m.conversation_id = chat_conversations.id)
     order by is_lead desc, started_at`,
    [day],
  )) as ChatConversation[]
  if (conversations.length === 0) return []

  const messages = (await sql().query(
    `select conversation_id, role, content, created_at from chat_messages
     where conversation_id = any($1::uuid[]) order by id`,
    [conversations.map((conversation) => conversation.id)],
  )) as (ChatMessage & { conversation_id: string })[]

  return conversations.map((conversation) => ({
    ...conversation,
    messages: messages.filter((message) => message.conversation_id === conversation.id),
  }))
}

/** Deletes conversations older than the retention period (messages go with them) and old counters. */
export async function deleteExpired(): Promise<number> {
  await ensureSchema()
  const deleted = await sql().query(
    `delete from chat_conversations where started_at < now() - make_interval(days => $1) returning id`,
    [RETENTION_DAYS],
  )
  await sql()`delete from chat_rate_limits where day < current_date - 1`
  return deleted.length
}
