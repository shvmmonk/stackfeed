import { promises as fs } from "node:fs";
import path from "node:path";
import { buildDigest } from "@/lib/digest";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

// Daily digest email.
// With RESEND_API_KEY + DIGEST_TO configured → sends via Resend.
// Otherwise → writes a preview to .data/digest.html (local/dev).
export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { subject, text, html } = await buildDigest();

  if (process.env.RESEND_API_KEY && process.env.DIGEST_TO) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.DIGEST_FROM ?? "StackFeed <digest@yourdomain.com>",
        to: [process.env.DIGEST_TO],
        subject,
        text,
        html,
      }),
    });
    if (!res.ok) {
      return Response.json({ ok: false, error: `Resend ${res.status}: ${await res.text()}` }, { status: 500 });
    }
    return Response.json({ ok: true, sent: true });
  }

  // Preview mode
  const dir = path.join(process.cwd(), ".data");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, "digest.html"), html, "utf8");
  await fs.writeFile(path.join(dir, "digest.txt"), text, "utf8");
  return Response.json({ ok: true, sent: false, preview: ".data/digest.html" });
}