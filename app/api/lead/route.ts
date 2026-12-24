import { NextResponse } from "next/server";
import { allowRequest, clientKey } from "@/lib/rate-limit";
import { validateAndRecomputeWebsiteEstimate } from "@/lib/website-estimator";

export const runtime = "nodejs";

const fieldLimits = {
  name: 160, business_name: 200, email: 254, phone: 50,
  preferred_contact: 25, current_website: 500, budget: 50, timeline: 160,
  details: 4000, business_summary: 4000, target_customer: 400,
  primary_action: 400, features: 3000, style_assets: 3000, tool: 80,
} as const;
const types = new Set(["contact", "demo", "tool_followup"]);
const maxRequestBytes = 49_152;

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    if (Number(request.headers.get("content-length") || 0) > maxRequestBytes) {
      return NextResponse.json({ error: "This message is too long." }, { status: 413 });
    }
    const stream = request.body?.getReader();
    if (!stream) throw new Error("Missing request body.");
    const decoder = new TextDecoder();
    let size = 0;
    let raw = "";
    while (true) {
      const chunk = await stream.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > maxRequestBytes) {
        void stream.cancel().catch(() => undefined);
        return NextResponse.json({ error: "This message is too long." }, { status: 413 });
      }
      raw += decoder.decode(chunk.value, { stream: true });
    }
    const parsed = JSON.parse(raw + decoder.decode());
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid payload.");
    body = parsed;
  } catch {
    return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  }

  if (body.company_site) return NextResponse.json({ ok: true });

  const formType = body.form_type;
  if (typeof formType !== "string" || !types.has(formType)) {
    return NextResponse.json({ error: "Invalid form." }, { status: 400 });
  }
  const payload: Record<string, unknown> = { form_type: formType, source: "yoursitesolution.com" };
  for (const [name, limit] of Object.entries(fieldLimits)) {
    const value = body[name];
    if (value === undefined) continue;
    if (typeof value !== "string" || value.length > limit) {
      return NextResponse.json({ error: "A field is invalid or too long." }, { status: 400 });
    }
    payload[name] = value.trim();
  }

  const email = typeof payload.email === "string" ? payload.email : "";
  const required = ["name", "business_name"];
  if (formType === "contact") required.push("details");
  if (formType === "demo") required.push("business_summary");
  if (!/^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(email) || required.some((name) => !payload[name])) {
    return NextResponse.json({ error: "Please complete the required fields." }, { status: 400 });
  }

  if (formType === "tool_followup" && body.tool_result && typeof body.tool_result === "object" && !Array.isArray(body.tool_result)) {
    const result = body.tool_result as Record<string, unknown>;
    const allowed = ["url", "strategy", "scores", "fix_first"];
    const summary = Object.fromEntries(allowed.filter((name) => name in result).map((name) => [name, result[name]]));
    if (JSON.stringify(summary).length <= 6000) payload.tool_result = summary;
  }

  if (
    (formType === "contact" || formType === "demo") &&
    body.website_estimate !== undefined &&
    body.website_estimate !== null
  ) {
    const validated = validateAndRecomputeWebsiteEstimate(body.website_estimate, {
      formType,
    });
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }
    payload.website_estimate = validated.estimate;
  }

  if (!allowRequest("lead:" + clientKey(request), 5, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Please wait before sending another message." }, { status: 429 });
  }

  const webhook = process.env.N8N_LEAD_WEBHOOK;
  if (!webhook) {
    console.error("N8N_LEAD_WEBHOOK is not configured.");
    return NextResponse.json({ error: "The contact form is temporarily unavailable." }, { status: 503 });
  }

  try {
    const forwarded = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        submitted_at: new Date().toISOString(),
        page_url: request.headers.get("referer")?.slice(0, 500) || "unknown",
        user_agent: request.headers.get("user-agent")?.slice(0, 500) || "unknown",
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (forwarded.ok) return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Lead webhook request failed.", error instanceof Error ? error.name : "Unknown error");
  }
  return NextResponse.json({ error: "The message could not be delivered right now." }, { status: 502 });
}
