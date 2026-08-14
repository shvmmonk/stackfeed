import { runIngestion } from "@/lib/ingest/run";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

// Seeds demo hackathon/event cards. Useful for local dev before the
// Devpost/Unstop/MLH scrapers ship.
export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const results = await runIngestion(["seed"]);
  return Response.json({ ok: true, results });
}