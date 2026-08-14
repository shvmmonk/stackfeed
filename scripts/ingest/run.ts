// CLI ingestion runner. Usage:
//   npm run ingest                     # run all sources (local file store)
//   npm run ingest hackernews github-trending
import { runIngestion, DEFAULT_SOURCES } from "../../src/lib/ingest/run";

async function main() {
  const sources = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULT_SOURCES;

  console.log(`[ingest] sources: ${sources.join(", ")}`);
  const results = await runIngestion(sources);

  for (const r of results) {
    if (r.error) {
      console.log(`[ingest] ${r.source}: ERROR — ${r.error}`);
    } else {
      console.log(`[ingest] ${r.source}: ${r.count} items fetched, ${r.upserted} new`);
    }
  }

  process.exit(results.some((r) => r.error) ? 1 : 0);
}

main();