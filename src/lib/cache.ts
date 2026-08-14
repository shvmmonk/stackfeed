// Optional Upstash Redis cache for hot feed responses.
// No-op unless UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN are set.

const URL = process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const ENABLED = Boolean(URL && TOKEN);

export function cacheEnabled(): boolean {
  return ENABLED;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  if (!ENABLED) return null;
  try {
    const res = await fetch(`${URL}/get/${encodeURIComponent(key)}`, {
      headers: { Authorization: `Bearer ${TOKEN}` },
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { result?: string };
    return body.result ? (JSON.parse(body.result) as T) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  if (!ENABLED) return;
  try {
    const encoded = encodeURIComponent(key);
    const body = JSON.stringify(value);
    const url = `${URL}/set/${encoded}?ex=${ttlSeconds}`;
    await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body,
    });
  } catch {}
}