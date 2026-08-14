import type { NextRequest } from "next/server";
import { getItems } from "@/lib/data";
import { cacheGet, cacheSet, cacheEnabled } from "@/lib/cache";
import type { ItemTypeFilter } from "@/lib/types";

export const dynamic = "force-dynamic";

const CACHE_TTL = 60; // seconds

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const typeParam = sp.get("type") ?? "all";
  const type: ItemTypeFilter =
    typeParam === "hackathon" || typeParam === "news" || typeParam === "event"
      ? typeParam
      : "all";
  const query = sp.get("q") ?? "";
  const source = sp.get("source") ?? undefined;
  const sortParam = sp.get("sort");
  const sort: "latest" | "deadline" = sortParam === "deadline" ? "deadline" : "latest";
  const interests = (sp.get("interests") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const cursor = sp.get("cursor");
  const limit = Number(sp.get("limit") ?? "20");

  const cacheKey = `items:${type}:${query}:${source ?? ""}:${sort}:${interests.join(",")}:${cursor ?? "0"}:${limit}`;

  if (cacheEnabled() && !query && !cursor) {
    const cached = await cacheGet<unknown>(cacheKey);
    if (cached) return Response.json(cached);
  }

  const result = await getItems({ type, query, source, sort, interests, cursor, limit });
  if (cacheEnabled() && !query && !cursor) await cacheSet(cacheKey, result, CACHE_TTL);
  return Response.json(result);
}