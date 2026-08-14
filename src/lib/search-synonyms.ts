// Lightweight "related topics" search expansion.
// Maps common query terms to related keywords so a search like "gpt"
// surfaces AI/LLM items even when the literal word "gpt" never appears.

const SYNONYMS: Record<string, string[]> = {
  gpt: ["ai", "llm", "openai", "model", "agent", "neural", "chatbot"],
  ai: ["gpt", "llm", "neural", "machine", "model", "agent", "genai", "deep"],
  "artificial intelligence": ["ai", "gpt", "llm", "neural"],
  llm: ["gpt", "ai", "language model", "openai"],
  openai: ["gpt", "llm", "ai"],
  model: ["ai", "llm", "gpt", "neural", "machine learning"],
  "machine learning": ["ai", "model", "neural", "data", "python"],
  python: ["ml", "data", "ai", "django", "pandas"],
  js: ["javascript", "typescript", "node", "react", "frontend", "web"],
  javascript: ["js", "typescript", "node", "react", "frontend", "web"],
  typescript: ["js", "node", "react", "frontend"],
  react: ["javascript", "frontend", "web", "js"],
  frontend: ["javascript", "react", "web", "css", "ui"],
  web: ["internet", "browser", "css", "html", "frontend", "javascript"],
  rust: ["kernel", "systems", "low-level", "compiler", "memory safety"],
  kernel: ["linux", "rust", "systems", "os"],
  db: ["database", "postgres", "sql", "data"],
  database: ["postgres", "sql", "data", "db"],
  postgres: ["sql", "database", "data"],
  sql: ["database", "postgres", "data"],
  data: ["database", "analytics", "ml", "ai", "big data"],
  crypto: ["bitcoin", "blockchain", "web3", "ethereum", "token"],
  bitcoin: ["crypto", "blockchain", "web3"],
  blockchain: ["crypto", "web3", "bitcoin", "ethereum"],
  security: ["privacy", "vulnerability", "hacking", "encryption", "cyber"],
  hacking: ["hackathon", "security", "exploit", "ctf"],
  cloud: ["aws", "azure", "gcp", "infrastructure", "kubernetes", "devops"],
  aws: ["cloud", "infrastructure", "devops"],
  kubernetes: ["docker", "cloud", "devops", "infrastructure"],
  docker: ["kubernetes", "containers", "cloud", "devops"],
  devops: ["cloud", "ci", "kubernetes", "deployment"],
  startup: ["funding", "vc", "y combinator", "startups", "scale"],
  funding: ["startup", "vc", "investment"],
  "open source": ["open-source", "github", "foss", "license"],
  "open-source": ["github", "foss", "license"],
  github: ["open-source", "repository", "code", "git"],
  git: ["github", "version control", "code"],
  mobile: ["ios", "android", "app", "phone", "swift", "kotlin"],
  ios: ["apple", "swift", "mobile", "app"],
  android: ["mobile", "app", "kotlin"],
  hardware: ["chip", "gpu", "processor", "circuit", "semiconductor"],
  gpu: ["chip", "hardware", "parallel", "cuda"],
  linux: ["kernel", "open-source", "unix", "os"],
  hackathon: ["mlh", "devpost", "hackerearth", "unstop", "prize", "submission"],
  mlh: ["hackathon", "devpost", "major league hacking"],
  conference: ["talk", "event", "summit", "meetup", "keynote"],
  meetup: ["event", "community", "talk", "networking"],
  event: ["conference", "meetup", "webinar", "talk"],
  webinar: ["event", "talk", "live", "online"],
};

function keyMatches(key: string, q: string): boolean {
  if (key === q) return true;
  if (key.startsWith(q)) {
    // Only treat as a match when q is a whole-word prefix ("open" → "open-source"),
    // not a random substring ("ai" must NOT match "blockchain"/"openai").
    const rest = key.slice(q.length);
    return rest.length > 0 && /^[\s-]/.test(rest);
  }
  return q.split(/\s+/).includes(key);
}

// Expand a query string into a list of keywords to match against.
// Always includes the original query, plus synonyms for any known terms.
export function expandQuery(rawQuery: string): string[] {
  const q = rawQuery.toLowerCase().trim();
  if (!q) return [];

  const terms = new Set<string>();
  for (const [key, related] of Object.entries(SYNONYMS)) {
    if (keyMatches(key, q)) {
      terms.add(key);
      related.forEach((r) => terms.add(r));
    }
  }
  // Include the raw query itself (and its whitespace tokens).
  terms.add(q);
  q.split(/\s+/).forEach((t) => t && terms.add(t));

  // Drop substrings already covered by a longer term to reduce noise.
  const sorted = Array.from(terms).sort((a, b) => b.length - a.length);
  const clean: string[] = [];
  for (const t of sorted) {
    if (!clean.some((c) => c !== t && c.includes(t))) clean.push(t);
  }
  return clean;
}

const WORD_RE = (term: string) => new RegExp(`\\b${escapeRegExp(term)}\\b`, "i");

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Does a single item's searchable text contain any of the expanded terms?
export function matchesExpanded(
  haystack: string,
  terms: string[]
): boolean {
  return terms.some((term) => {
    if (term.length >= 3) return haystack.includes(term);
    return WORD_RE(term).test(haystack);
  });
}

// Build the OR-query string used by Postgres websearch.
// NOTE: use the word "OR", not "|" — websearch_to_tsquery on Supabase/Postgres
// treats the pipe as a literal and matches nothing.
export function buildSearchQuery(rawQuery: string): string {
  const terms = expandQuery(rawQuery).filter((t) => t.length >= 2);
  return terms
    .map((t) => (t.includes(" ") ? `"${t}"` : t))
    .join(" OR ");
}