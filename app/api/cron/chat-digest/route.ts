import { timingSafeEqual } from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"
import { conversationsStartedOn, deleteExpired } from "@/lib/chat/db"
import { sendDailyDigest } from "@/lib/chat/email"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 60

/**
 * Runs every day at 08:00 UTC (vercel.json). Vercel calls it with
 * "Authorization: Bearer <CRON_SECRET>". It emails yesterday's conversations
 * (nothing if there were none) and deletes those past the retention period.
 * For a manual run, ?date=YYYY-MM-DD picks another day.
 */
function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  const given = Buffer.from(request.headers.get("authorization") ?? "")
  const expected = Buffer.from(`Bearer ${secret}`)
  return given.length === expected.length && timingSafeEqual(given, expected)
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 })

  const requested = request.nextUrl.searchParams.get("date")
  if (requested && !/^\d{4}-\d{2}-\d{2}$/.test(requested)) {
    return NextResponse.json({ error: "invalid date" }, { status: 400 })
  }
  const day = requested ?? new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

  try {
    const conversations = await conversationsStartedOn(day)
    if (conversations.length > 0) await sendDailyDigest(day, conversations)
    const deleted = await deleteExpired()

    return NextResponse.json({
      day,
      conversations: conversations.length,
      leads: conversations.filter((conversation) => conversation.is_lead).length,
      emailSent: conversations.length > 0,
      deleted,
    })
  } catch (error) {
    console.error("[chat-digest]", error)
    return NextResponse.json({ error: "failed" }, { status: 500 })
  }
}
