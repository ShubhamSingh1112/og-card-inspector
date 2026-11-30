import { NextResponse } from "next/server";

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ success: false, error: "Please check the form and try again." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ success: false, error: "Please check the form and try again." }, { status: 400 });
  const fields = body as Record<string, unknown>;
  const name = typeof fields.name === "string" ? fields.name.trim() : "";
  const email = typeof fields.email === "string" ? fields.email.trim() : "";
  const subject = typeof fields.subject === "string" ? fields.subject : "";
  const message = typeof fields.message === "string" ? fields.message.trim() : "";
  if (!name || name.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 8 || message.length > 4000 || !["feedback", "support", "idea", "other"].includes(subject)) {
    return NextResponse.json({ success: false, error: "Please add a valid name, email, topic, and message." }, { status: 400 });
  }
  const webhookUrl = process.env.CONTACT_WEBHOOK_URL;
  if (!webhookUrl) return NextResponse.json({ success: false, error: "The contact inbox is not connected yet. Please try again later." }, { status: 503 });
  try {
    const response = await fetch(webhookUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, subject, message, source: "og-inspector", date: new Date().toISOString() }), signal: AbortSignal.timeout(8000) });
    if (!response.ok) return NextResponse.json({ success: false, error: "We couldn’t send your note right now. Please try again later." }, { status: 502 });
    return NextResponse.json({ success: true });
  } catch { return NextResponse.json({ success: false, error: "We couldn’t send your note right now. Please try again later." }, { status: 502 }); }
}
