import * as cheerio from "cheerio";
import type { FeedItem } from "../types";

const USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36";

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`fetch ${url}: ${res.status}`);
  const text = await res.text();
  if (text.startsWith("<")) throw new Error(`non-JSON response from ${url}`);
  return JSON.parse(text) as T;
}

async function getHtml(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
  });
  if (!res.ok) throw new Error(`fetch ${url}: ${res.status}`);
  return res.text();
}

function daysFromNowText(days: number): string {
  return new Date(Date.now() + days * 86400000).toISOString();
}

// "12 days left" / "Ends soon" / "Submissions close in 5 days"
function parseDeadline(text: string): string | null {
  const days = /(\d+)\s*days?(?:\s*(?:left|from now))?/i.exec(text);
  if (days) return daysFromNowText(Number(days[1]));
  const hours = /(\d+)\s*hours/i.exec(text);
  if (hours) return daysFromNowText(Number(hours[1]) / 24);
  return null;
}

// Parse "Aug 29 - Sep 01, 2026" → start ISO (and end ISO when given).
function parseRange(text: string): { start: string; end?: string } | null {
  const m = /([A-Z][a-z]{2})\s+(\d{1,2})\s*[-–—]\s*([A-Z][a-z]{2})?\s*(\d{1,2}),\s*(\d{4})/.exec(text);
  if (!m) {
    const single = /([A-Z][a-z]{2})\s+(\d{1,2}),\s*(\d{4})/.exec(text);
    if (!single) return null;
    const d = new Date(`${single[1]} ${single[2]}, ${single[3]}`);
    return Number.isNaN(d.getTime()) ? null : { start: d.toISOString() };
  }
  const [, m1, d1, m2, d2, y] = m;
  const start = new Date(`${m1} ${d1}, ${y}`);
  let end: string | undefined;
  if (m2 && d2) {
    const e = new Date(`${m2} ${d2}, ${y}`);
    if (!Number.isNaN(e.getTime())) end = e.toISOString();
  }
  return Number.isNaN(start.getTime()) ? null : { start: start.toISOString(), end };
}

// ---------------------------------------------------------------------------
// MLH — Inertia JSON payload embedded in <script data-page="app">.
// ---------------------------------------------------------------------------
interface MlhEvent {
  name: string;
  startsAt: string;
  endsAt: string;
  url: string;
  location: string;
  formatType: "physical" | "digital" | string;
  backgroundUrl?: string;
}

interface MlhPage {
  props?: { upcomingEvents?: MlhEvent[] };
}

export async function fetchMLH(): Promise<FeedItem[]> {
  const html = await getHtml("https://mlh.io/events");
  const $ = cheerio.load(html);
  const raw = $('script[data-page="app"]').first().text();
  if (!raw) throw new Error("MLH data-page payload not found");
  const page = JSON.parse(raw) as MlhPage;
  const events = page.props?.upcomingEvents ?? [];

  return events.map((e) => {
    const tags = ["hackathon", "mlh", e.formatType === "physical" ? "in-person" : "online"];
    return {
      id: `mlh-${e.name}`,
      type: "hackathon" as const,
      title: e.name,
      summary: `MLH hackathon in ${e.location}. ${
        e.formatType === "physical" ? "In-person event" : "Participate from anywhere"
      }. Runs ${formatRange(e.startsAt, e.endsAt)}.`,
      source: "MLH",
      url: e.url.startsWith("http") ? e.url : `https://mlh.io${e.url}`,
      source_url: `mlh:${e.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      date: e.startsAt,
      deadline: e.startsAt,
      location: e.location,
      tags,
      image_url: e.backgroundUrl ?? undefined,
      details: { organizer: "Major League Hacking" },
      published_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    } satisfies FeedItem;
  });
}

function formatRange(start: string, end: string): string {
  const s = new Date(start);
  const e = new Date(end);
  const opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
  return `${s.toLocaleDateString("en-US", opts)}${e ? " – " + e.toLocaleDateString("en-US", opts) : ""}`;
}

// ---------------------------------------------------------------------------
// Devpost — official-ish JSON API used by their frontend.
// ---------------------------------------------------------------------------
interface DevpostHackathon {
  id: number;
  title: string;
  url: string;
  displayed_location: { location: string };
  open_state: string;
  thumbnail_url?: string;
  time_left_to_submission?: string;
  submission_period_dates?: string;
  themes?: Array<{ name: string }>;
  prize_amount?: string;
  registrations_count?: number;
  organization_name?: string;
}

export async function fetchDevpost(): Promise<FeedItem[]> {
  const j = await getJson<{ hackathons: DevpostHackathon[] }>(
    "https://devpost.com/api/hackathons?status=upcoming&page=1"
  );

  return j.hackathons.map((h) => {
    const location = h.displayed_location?.location ?? "Online";
    const tags = [
      "hackathon",
      "devpost",
      ...(h.themes ?? []).map((t) => t.name.toLowerCase()),
    ];
    const deadline =
      parseDeadline(h.time_left_to_submission ?? "") ??
      parseRange(h.submission_period_dates ?? "")?.start ??
      undefined;
    const prize = h.prize_amount ? stripTags(h.prize_amount) : undefined;

    return {
      id: `devpost-${h.id}`,
      type: "hackathon" as const,
      title: h.title,
      summary: `${h.title}${prize ? ` — ${prize} in prizes` : ""}${h.organization_name ? ` hosted by ${h.organization_name}` : ""}.${
        h.submission_period_dates ? ` Runs ${h.submission_period_dates}.` : ""
      }`,
      source: "Devpost",
      url: h.url,
      source_url: `devpost:${h.id}`,
      deadline,
      date: parseRange(h.submission_period_dates ?? "")?.start ?? undefined,
      location,
      tags,
      image_url: h.thumbnail_url ? `https:${h.thumbnail_url}` : undefined,
      details: {
        prize: prize || undefined,
        organizer: h.organization_name ?? "Devpost",
        participants: h.registrations_count ? String(h.registrations_count) : undefined,
      },
      published_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    } satisfies FeedItem;
  });
}

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

// ---------------------------------------------------------------------------
// Unstop — heavily dynamic React SPA with anti-bot measures. This is a stub;
// swap in Playwright for live scraping.
// ---------------------------------------------------------------------------
export async function fetchUnstop(): Promise<FeedItem[]> {
  try {
    const html = await getHtml("https://unstop.com/hackathons");
    const $ = cheerio.load(html);
    const items: FeedItem[] = [];
    $('a[href*="hackathon"], [class*="card"]').each((_, el) => {
      const node = $(el);
      const title = node.attr("title") ?? node.find("h2, h3, h4").first().text().trim();
      if (!title || title.length < 5) return;
      const url = node.attr("href") ?? "";
      items.push({
        id: `unstop-${title}`,
        type: "hackathon",
        title,
        summary: title,
        source: "Unstop",
        url: url.startsWith("http") ? url : `https://unstop.com${url}`,
        source_url: `unstop:${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        location: "India",
        tags: ["hackathon", "unstop"],
        details: { organizer: "Unstop" },
        published_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      });
    });
    return items;
  } catch (err) {
    console.warn("[ingest] Unstop requires a JS-rendering crawler (Playwright):", (err as Error).message);
    return [];
  }
}

export async function fetchHackathons(): Promise<FeedItem[]> {
  const results = await Promise.allSettled([fetchMLH(), fetchDevpost(), fetchUnstop()]);
  return results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
}