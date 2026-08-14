import * as cheerio from "cheerio";
import type { FeedItem } from "../types";
import { pickImageFor } from "../images";

const TRENDING_URL = "https://github.com/trending";

const USER_AGENT =
  "StackFeed-bot/0.1 (+https://stackfeed.dev; ingestion crawler)";

interface RawRepo {
  owner: string;
  name: string;
  fullName: string;
  description: string;
  language: string;
  stars: string;
  todayStars: string;
  url: string;
  topics: string[];
}

export async function fetchGithubTrending(
  since: "daily" | "weekly" | "monthly" = "daily"
): Promise<FeedItem[]> {
  const url = since === "daily" ? TRENDING_URL : `${TRENDING_URL}?since=${since}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "text/html",
    },
  });
  if (!res.ok) throw new Error(`GitHub trending: ${res.status}`);
  const html = await res.text();
  return parseTrendingHtml(html);
}

export function parseTrendingHtml(html: string): FeedItem[] {
  const $ = cheerio.load(html);
  const repos: RawRepo[] = [];

  $("article.Box-row").each((_, el) => {
    const node = $(el);
    const link = node.find("h2 a").first();
    const fullName = (link.attr("href") ?? "").trim().replace(/^\//, "");
    const [owner, name] = fullName.split("/");

    const desc = node.find("p").first().text().trim();
    const lang = node.find('[itemprop="programmingLanguage"]').first().text().trim();
    const stars = node.find('a[href$="/stargazers"]').first().text().trim();
    const today = node
      .find(".float-sm-right")
      .first()
      .text()
      .replace(/\s+/g, " ")
      .trim();
    const topics: string[] = [];
    node.find("a.topic-tag").each((_, t) => {
      topics.push($(t).text().trim());
    });

    if (!owner || !name) return;
    repos.push({
      owner,
      name,
      fullName: `${owner}/${name}`,
      description: desc,
      language: lang,
      stars,
      todayStars: today,
      url: `https://github.com/${owner}/${name}`,
      topics,
    });
  });

  return repos.map((repo) => {
    const tags = ["github", "open-source", ...(repo.language ? [repo.language] : []), ...repo.topics];
    const summary =
      repo.description ||
      `Trending ${repo.language ? repo.language + " " : ""}repository by ${repo.owner}.`;
    return {
      id: `gh-${repo.owner}-${repo.name}`,
      type: "news",
      title: repo.fullName,
      summary,
      source: "GitHub Trending",
      url: repo.url,
      source_url: `github:${repo.fullName}`,
      tags,
      image_url: pickImageFor({
        title: repo.fullName,
        summary: repo.description,
        tags,
        type: "news",
      }),
      published_at: new Date().toISOString(),
      details: {
        language: repo.language,
        stars: repo.stars,
        today_stars: repo.todayStars,
        topics: repo.topics,
      },
      created_at: new Date().toISOString(),
    } satisfies FeedItem;
  });
}