import { getItems } from "./data";
import { deadlineLabel } from "./time";
import type { FeedItem } from "./types";

// Builds a daily digest (plain text + HTML) from the freshest items.
// Wiring up an email provider is optional — see /api/cron/digest.

function renderItem(i: FeedItem): string {
  const lines = [
    `• ${i.title}`,
    `  ${i.source}${i.deadline ? ` · ${deadlineLabel(i.deadline)}` : ""}`,
    `  ${i.summary}`,
    `  ${i.url}`,
  ];
  return lines.join("\n");
}

export async function buildDigest(): Promise<{ subject: string; text: string; html: string }> {
  const [news, hackathons, events] = await Promise.all([
    getItems({ type: "news", limit: 8 }),
    getItems({ type: "hackathon", limit: 5, sort: "deadline" }),
    getItems({ type: "event", limit: 4 }),
  ]);

  const subject = `StackFeed digest — ${new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}`;

  const text = [
    "StackFeed Daily Digest",
    "=====================",
    "",
    "TOP TECH NEWS",
    ...news.items.map(renderItem),
    "",
    "HACKATHONS CLOSING SOON",
    ...hackathons.items.map(renderItem),
    "",
    "EVENTS & CONFERENCES",
    ...events.items.map(renderItem),
    "",
    "— StackFeed",
  ].join("\n");

  const card = (i: FeedItem) => `
    <div style="border:1px solid #26262c;border-radius:12px;padding:12px 14px;margin:10px 0;">
      <div style="color:#f5c542;font-size:11px;text-transform:uppercase;letter-spacing:.04em;">${i.source}${i.deadline ? " · " + deadlineLabel(i.deadline) : ""}</div>
      <div style="font-size:15px;font-weight:600;margin:4px 0;color:#fafafa;">${i.title}</div>
      <div style="font-size:13px;color:#a1a1aa;margin-bottom:6px;">${i.summary}</div>
      <a href="${i.url}" style="font-size:13px;color:#f5c542;text-decoration:none;">Open source →</a>
    </div>`;

  const html = `
  <body style="background:#09090b;color:#e4e4e7;font-family:-apple-system,Segoe UI,Roboto,sans-serif;padding:24px;">
    <h1 style="font-size:20px;margin:0 0 4px;">⚡ StackFeed Digest</h1>
    <p style="color:#8b8b93;font-size:13px;margin:0 0 20px;">${new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
    <h2 style="font-size:15px;color:#f5c542;text-transform:uppercase;letter-spacing:.05em;">Top tech news</h2>
    ${news.items.map(card).join("")}
    <h2 style="font-size:15px;color:#f5c542;text-transform:uppercase;letter-spacing:.05em;">Hackathons closing soon</h2>
    ${hackathons.items.map(card).join("")}
    <h2 style="font-size:15px;color:#f5c542;text-transform:uppercase;letter-spacing:.05em;">Events & conferences</h2>
    ${events.items.map(card).join("")}
    <p style="color:#71717a;font-size:12px;margin-top:24px;">Powered by StackFeed</p>
  </body>`;

  return { subject, text, html };
}