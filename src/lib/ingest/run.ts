import { fetchHackerNews } from "./hackernews";
import { fetchGithubTrending } from "./github-trending";
import { seedHackathonsAndEvents } from "./seed";
import { fetchHackathons } from "./hackathons";
import { upsertItems } from "../data";
import type { FeedItem } from "../types";

export interface IngestSummary {
  source: string;
  count: number;
  upserted: number;
  error?: string;
}

export async function runIngestion(sources: string[]): Promise<IngestSummary[]> {
  const jobs: Array<{ name: string; run: () => FeedItem[] | Promise<FeedItem[]> }> = [];

  if (sources.includes("hackernews") || sources.includes("all")) {
    jobs.push({ name: "hackernews", run: fetchHackerNews });
  }
  if (sources.includes("github-trending") || sources.includes("all")) {
    jobs.push({ name: "github-trending", run: fetchGithubTrending });
  }
  if (sources.includes("seed") || sources.includes("all")) {
    jobs.push({ name: "seed", run: seedHackathonsAndEvents });
  }
  if (sources.includes("hackathons")) {
    jobs.push({ name: "hackathons", run: fetchHackathons });
  }

  const results: IngestSummary[] = [];
  await Promise.all(
    jobs.map(async (job) => {
      try {
        const items = await job.run();
        // Dedup across sources by source_url before writing.
        const seen = new Set<string>();
        const unique = items.filter((i) => {
          const key = i.source_url ?? i.url;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        const { upserted } = await upsertItems(unique);
        results.push({ source: job.name, count: unique.length, upserted });
      } catch (err) {
        results.push({
          source: job.name,
          count: 0,
          upserted: 0,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    })
  );
  return results;
}

export const DEFAULT_SOURCES = ["hackernews", "github-trending", "seed"];