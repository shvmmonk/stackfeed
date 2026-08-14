// Context-aware image picker. Maps content keywords to curated Unsplash CDN
// photos (permanent, hotlinkable). Runs at ingestion time and the chosen URL
// is stored on the item — nothing fetched live when rendering the feed.

interface ImageCandidate {
  re: RegExp;
  url: string;
}

const u = (id: string, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=60`;

export const IMAGES = {
  ai: u("photo-1620712943543-bcc4688e7485"),
  robot: u("photo-1485827404703-89b55fcc595e"),
  code: u("photo-1461749280684-dccba630e2f6"),
  laptop: u("photo-1498050108023-c5249f4df085"),
  servers: u("photo-1558494949-ef010cbdcc31"),
  team: u("photo-1522071820081-009f0129c71c"),
  hackathon: u("photo-1504384308090-c894fdcc538d"),
  conference: u("photo-1540575467063-178a50c2df87"),
  rocket: u("photo-1517976487492-5750f3195933"),
  data: u("photo-1551288049-bebda4e38f71"),
  cloud: u("photo-1605745341112-85968b19335b"),
  security: u("photo-1563013544-824ae1b704d3"),
  webdev: u("photo-1547658719-da2b51169166"),
  startup: u("photo-1521737604893-d14cc237f11d"),
  mobile: u("photo-1512941937669-90a1b58e7e9c"),
  crypto: u("photo-1639322537228-f710d846310a"),
  blockchain: u("photo-1621504450181-5d356f61d307"),
  engineer: u("photo-1581091226825-a6a2a5aee158"),
  workspace: u("photo-1497366216548-37526070297c"),
  circuit: u("photo-1555617981-11acbc37b8b3"),
  lightbulb: u("photo-1507413245164-6160d8298b31"),
  map: u("photo-1526778548025-fa2f459cd5c1"),
} as const;

const CANDIDATES: ImageCandidate[] = [
  { re: /\b(ai|gpt|llm|ml|machine|neural|agent|model|deep)\b/i, url: IMAGES.ai },
  { re: /\b(robot|robotics)\b/i, url: IMAGES.robot },
  { re: /\b(rust|kernel|low-level|compiler)\b/i, url: IMAGES.code },
  { re: /\b(database|postgres|sql|data)\b/i, url: IMAGES.data },
  { re: /\b(cloud|aws|gcp|azure|infra|kubernetes|docker)\b/i, url: IMAGES.cloud },
  { re: /\b(server|datacenter|deploy)\b/i, url: IMAGES.servers },
  { re: /\b(security|privacy|crypto|encrypt)\b/i, url: IMAGES.security },
  { re: /\b(web|frontend|css|design|react)\b/i, url: IMAGES.webdev },
  { re: /\b(startup|funding|startup)\b/i, url: IMAGES.startup },
  { re: /\b(mobile|ios|android|phone|app)\b/i, url: IMAGES.mobile },
  { re: /\b(crypto|bitcoin|blockchain|web3)\b/i, url: IMAGES.crypto },
  { re: /\b(hardware|chip|gpu|processor|circuit)\b/i, url: IMAGES.circuit },
  { re: /\b(ai|genai)\b/i, url: IMAGES.ai },
];

const TYPE_FALLBACK = {
  hackathon: IMAGES.hackathon,
  news: IMAGES.code,
  event: IMAGES.conference,
} as const;

export function pickImageFor(input: {
  title: string;
  summary?: string;
  tags?: string[];
  type: "hackathon" | "news" | "event";
}): string {
  const haystack = `${input.title} ${input.summary ?? ""} ${(input.tags ?? []).join(" ")}`;
  for (const c of CANDIDATES) {
    if (c.re.test(haystack)) return c.url;
  }
  return TYPE_FALLBACK[input.type];
}