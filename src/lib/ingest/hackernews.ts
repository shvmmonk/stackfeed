import type { FeedItem } from "../types";
import { pickImageFor } from "../images";

export const HN_SOURCES = ["Hacker News", "Y Combinator"] as const;

interface HNItem {
  id: number;
  title?: string;
  url?: string;
  score?: number;
  descendants?: number;
  time?: number;
  by?: string;
  type?: string;
}

async function get(id: number): Promise<HNItem> {
  const res = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`);
  if (!res.ok) throw new Error(`HN fetch ${id}: ${res.status}`);
  return res.json();
}

export async function fetchHackerNews(): Promise<FeedItem[]> {
  const res = await fetch("https://hacker-news.firebaseio.com/v0/topstories.json");
  if (!res.ok) throw new Error(`HN topstories: ${res.status}`);
  const ids: number[] = await res.json();
  const first = ids.slice(0, 60);

  const items = (await Promise.all(first.map(get))).filter(
    (i): i is HNItem => Boolean(i && i.title && i.url && i.type === "story")
  );

  return items.map((item) => {
    const sourceUrl = item.url!;
    const domain = safeDomain(sourceUrl);
    const tags = ["news", "tech"];
    return {
      id: `hn-${item.id}`,
      type: "news",
      title: item.title!,
      summary: hnSummary(item),
      source: domain ? `${domain} · Hacker News` : "Hacker News",
      url: sourceUrl,
      source_url: `hn:${item.id}`,
      tags,
      image_url: pickImageFor({ title: item.title!, tags, type: "news" }),
      published_at: item.time ? new Date(item.time * 1000).toISOString() : undefined,
      details: {
        score: item.score,
        comments: item.descendants,
        author: item.by,
        language: "english",
      },
      created_at: new Date().toISOString(),
    } satisfies FeedItem;
  });
}

function hnSummary(item: HNItem): string {
  const bits: string[] = [];
  if (typeof item.score === "number") bits.push(`${item.score} points`);
  if (typeof item.descendants === "number") bits.push(`${item.descendants} comments`);
  return bits.join(" · ");
}

export function safeDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}