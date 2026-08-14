import type { NextRequest } from "next/server";
import { hasSupabase } from "@/lib/supabase";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getSavedItemIds, addBookmark, removeBookmark } from "@/lib/data";

export const dynamic = "force-dynamic";

async function getUserIdFromRequest(request: NextRequest): Promise<string | null> {
  if (!hasSupabase()) {
    // Demo mode: no real auth. Accept an explicit user id for local testing.
    return request.nextUrl.searchParams.get("userId");
  }
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user.id;
}

export async function GET(request: NextRequest) {
  const userId = await getUserIdFromRequest(request);
  if (!userId) return Response.json({ items: [] }, { status: 401 });
  const items = await getSavedItemIds(userId);
  return Response.json({ items });
}

export async function POST(request: NextRequest) {
  const userId = await getUserIdFromRequest(request);
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { itemId?: string } | null;
  if (!body?.itemId) return Response.json({ error: "itemId required" }, { status: 400 });

  const ok = await addBookmark(userId, body.itemId);
  return Response.json({ ok }, { status: ok ? 200 : 500 });
}

export async function DELETE(request: NextRequest) {
  const userId = await getUserIdFromRequest(request);
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });

  const itemId = request.nextUrl.searchParams.get("itemId");
  if (!itemId) return Response.json({ error: "itemId required" }, { status: 400 });

  const ok = await removeBookmark(userId, itemId);
  return Response.json({ ok }, { status: ok ? 200 : 500 });
}