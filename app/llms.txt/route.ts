import { siteSummary } from "@/lib/site-summary"

/** /llms.txt — a plain-language summary for AI assistants (llmstxt.org). The text lives in lib/site-summary.ts. */
export const dynamic = "force-static"

export function GET() {
  return new Response(siteSummary(), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  })
}
