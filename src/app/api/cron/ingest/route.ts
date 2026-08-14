import { runIngestion } from "@/lib/ingest/run";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

// Single daily entry point (fits Vercel's free Hobby limit of 1 cron/day).
// Runs every source: news, trending, hackathons, and demo seed.
export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const results = await runIngestion(["hackernews", "github-trending", "hackathons", "seed"]);
  return Response.json({ ok: true, results });
}