import { runIngestion } from "@/lib/ingest/run";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

// Daily: scrape Devpost + MLH hackathon listings (Unstop is a stub for now).
export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const results = await runIngestion(["hackathons"]);
  return Response.json({ ok: true, results });
}