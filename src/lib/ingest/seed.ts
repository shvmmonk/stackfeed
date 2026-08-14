import type { FeedItem } from "../types";
import { IMAGES } from "../images";

function daysFromNow(days: number, hour = 9): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

// Demo hackathon + event content so the feed has full type coverage
// until the Devpost/Unstop/MLH scrapers ship. These are illustrative,
// not live listings — replace with real scrapers in production.
export function seedHackathonsAndEvents(): FeedItem[] {
  const now = Date.now();
  const ts = (offsetH = 0) => new Date(now - offsetH * 3600000).toISOString();

  // Evergreen demo news so the News tab and search have content even on a
  // fresh instance (e.g. the Vercel demo, where file storage is ephemeral).
  const news = (
    title: string,
    summary: string,
    tags: string[],
    source: string,
    img: string,
    hoursAgo: number,
    url: string,
    hnId: number
  ): FeedItem => ({
    id: `seed-news-${hnId}`,
    image_url: img,
    type: "news",
    title,
    summary,
    source,
    url,
    source_url: `seed:news-${hnId}`,
    tags: ["news", ...tags],
    details: { score: Math.floor(80 + Math.random() * 900), comments: Math.floor(20 + Math.random() * 300), author: "demo" },
    published_at: ts(hoursAgo),
    created_at: ts(hoursAgo),
  });

  const demoNews: FeedItem[] = [
    news(
      "Rust 1.9x lands: async closures, new trait solver, and 20% faster builds",
      "The compiler team shipped a long-awaited batch of improvements. async closures are stable, the new trait solver handles more edge cases, and incremental builds got noticeably faster.",
      ["rust", "systems", "compiler"],
      "Hacker News · demo",
      IMAGES.engineer,
      3,
      "https://news.ycombinator.com",
      9001
    ),
    news(
      "Postgres 18: query planner rewrites, JSONB speedups, and managed-extension support",
      "The new major release focuses on performance and reliability. Parallel plans improve by up to 4x on analytics workloads, and JSONB ops got a big speed bump.",
      ["database", "postgres", "sql", "data"],
      "Hacker News · demo",
      IMAGES.data,
      6,
      "https://news.ycombinator.com",
      9002
    ),
    news(
      "The boring but correct way to scale WebSockets to a million connections",
      "A field guide from the team behind a real-time infra product: connection orchestration, backpressure, and what to measure before you add a third server.",
      ["cloud", "infrastructure", "devops"],
      "Hacker News · demo",
      IMAGES.servers,
      9,
      "https://news.ycombinator.com",
      9003
    ),
    news(
      "CUDA-first LLM inference: 3x tokens/s with continuous batching on consumer GPUs",
      "An open-source inference stack that squeezes consumer hardware. Includes attention-kernel tricks and a no-compromise quantization story.",
      ["ai", "llm", "gpt", "model"],
      "Hacker News · demo",
      IMAGES.ai,
      12,
      "https://news.ycombinator.com",
      9004
    ),
    news(
      "Deno 2.1 removes the last reasons to not use it for backend services",
      "Package manager integration, npm compatibility, and a smaller runtime footprint. The team argues production workloads no longer need a Node compatibility shim.",
      ["javascript", "typescript", "node"],
      "Hacker News · demo",
      IMAGES.webdev,
      15,
      "https://news.ycombinator.com",
      9005
    ),
    news(
      "A tiny CSPRNG in pure WebAssembly — audit notes included",
      "A from-scratch implementation with a write-up of the audit: constant-time operations, side channels, and why you should still prefer the platform crypto API.",
      ["security", "crypto", "web"],
      "Hacker News · demo",
      IMAGES.security,
      18,
      "https://news.ycombinator.com",
      9006
    ),
    news(
      "Why small AI startups are winning over big labs (and what that means for tooling)",
      "Analysis of the open-model ecosystem: fine-tuned small models, strong toolchains, and the surprising economics that let small teams ship faster.",
      ["startup", "ai", "funding"],
      "Hacker News · demo",
      IMAGES.startup,
      21,
      "https://news.ycombinator.com",
      9007
    ),
    news(
      "Switching a 10M-user service from Python to Rust: the 18-month post-mortem",
      "Honest breakdown of what got faster, what got harder, and the migration order that kept the service green the whole time.",
      ["rust", "python", "devops"],
      "Hacker News · demo",
      IMAGES.circuit,
      24,
      "https://news.ycombinator.com",
      9008
    ),
    news(
      "Kubernetes on the edge: how a CDN runs 40k clusters across 300 PoPs",
      "Operator patterns, GitOps at scale, and the control-plane design that makes autonomous clusters practical.",
      ["kubernetes", "docker", "cloud", "devops"],
      "Hacker News · demo",
      IMAGES.cloud,
      27,
      "https://news.ycombinator.com",
      9009
    ),
    news(
      "The index-fund era of open source: who actually funds the tools you use",
      "A report on maintainer funding, foundation support, and the corporate backers behind the most-used libraries.",
      ["startup", "github", "funding"],
      "Hacker News · demo",
      IMAGES.team,
      30,
      "https://news.ycombinator.com",
      9010
    ),
    news(
      "TypeScript 6: a look at the native Go-based compiler preview",
      "The announced rewrite brings 10x type-checking speed. We dig into what changes for everyday projects and what stays the same.",
      ["typescript", "javascript", "compiler"],
      "Hacker News · demo",
      IMAGES.code,
      33,
      "https://news.ycombinator.com",
      9011
    ),
    news(
      "Building mobile-first LLM apps: on-device model tricks that don't suck",
      "A practical tour of 1B–7B parameter models on phones: quantization, streaming, offline fallbacks, and battery-aware inference.",
      ["mobile", "ai", "llm", "app"],
      "Hacker News · demo",
      IMAGES.mobile,
      36,
      "https://news.ycombinator.com",
      9012
    ),
  ];

  const extra = [
    {
      id: "seed-hack-fintech",
      image_url: IMAGES.crypto,
      type: "hackathon" as const,
      title: "FinTech x AI Hackathon: Fraud Detection Challenge",
      summary:
        "Use ML to detect fraud in real time on a synthetic payments dataset. Cash bounties + interviews with fintech sponsors.",
      source: "Devpost",
      url: "https://devpost.com/hackathons",
      source_url: "seed:fintech-fraud",
      deadline: daysFromNow(8),
      date: daysFromNow(4),
      location: "Online",
      tags: ["hackathon", "ai", "security", "crypto"],
      details: { prize: "$12,000", organizer: "FinTech Alliance", participants: "1,900+", difficulty: "Intermediate" },
      published_at: ts(10),
      created_at: ts(10),
    },
    {
      id: "seed-hack-blockchain",
      image_url: IMAGES.blockchain,
      type: "hackathon" as const,
      title: "Web3 Build Week: Zero-Knowledge + Smart Wallets",
      summary:
        "Build on account abstraction with sponsored gas. Labs from wallet teams, prize pool in stablecoins.",
      source: "HackerEarth",
      url: "https://www.hackerearth.com/challenges/hackathon/",
      source_url: "seed:web3-build-week",
      deadline: daysFromNow(15),
      date: daysFromNow(10),
      location: "Remote",
      tags: ["hackathon", "crypto", "blockchain", "web3"],
      details: { prize: "$30,000", organizer: "Build Week DAO", participants: "2,700+", difficulty: "All levels" },
      published_at: ts(5),
      created_at: ts(5),
    },
    {
      id: "seed-event-opensource",
      image_url: IMAGES.hackathon,
      type: "event" as const,
      title: "Open Source Contributor Day: Kernels & Databases",
      summary:
        "One-day mentored contribution sprint for Linux kernel, PostgreSQL, and Redis ecosystems. Good first issues prepared.",
      source: "Meetup",
      url: "https://meetup.com",
      source_url: "seed:oss-contributor-day",
      date: daysFromNow(14, 9),
      location: "Bangalore + Online",
      tags: ["event", "meetup", "open-source", "github"],
      details: { organizer: "OSC India", spots: "300 attendees" },
      published_at: ts(35),
      created_at: ts(35),
    },
    {
      id: "seed-event-ai-eng",
      image_url: IMAGES.conference,
      type: "event" as const,
      title: "AI Engineering Summit: Agents in Production",
      summary:
        "Talks and panels on agent evaluation, tool-use reliability, and running LLM workloads at scale. Networking mixer included.",
      source: "GOTO",
      url: "https://goto-conf.com",
      source_url: "seed:ai-eng-summit",
      date: daysFromNow(21, 9),
      location: "Berlin + Live stream",
      tags: ["event", "conference", "ai", "llm"],
      details: { organizer: "AI Engineering Guild", spots: "Early-bird until day 8" },
      published_at: ts(45),
      created_at: ts(45),
    },
  ] as FeedItem[];

  return [
    {
      id: "seed-mlh",
      image_url: IMAGES.robot,
      type: "hackathon",
      title: "MLH Fellowship Hackathon: Build with AI Agents",
      summary:
        "Build an AI agent that ships. 36-hour virtual hackathon with mentors, workshops, and $20k in prizes.",
      source: "MLH",
      url: "https://mlh.io",
      source_url: "seed:mlh-ai-agents",
      deadline: daysFromNow(5),
      date: daysFromNow(2),
      location: "Remote · Worldwide",
      tags: ["hackathon", "ai", "mlh"],
      details: {
        prize: "$20,000",
        prize_currency: "USD",
        organizer: "Major League Hacking",
        participants: "2,400+",
        difficulty: "Beginner friendly",
      },
      published_at: ts(20),
      created_at: ts(20),
    },
    {
      id: "seed-devpost",
      image_url: IMAGES.workspace,
      type: "hackathon",
      title: "Devpost × Supabase AI Hackathon",
      summary:
        "Ship a full-stack app on Supabase in 2 weeks. Use AI features, win cash + credits. Top projects get deployed on the homepage.",
      source: "Devpost",
      url: "https://devpost.com/hackathons",
      source_url: "seed:devpost-supabase-ai",
      deadline: daysFromNow(12),
      date: daysFromNow(1),
      location: "Online",
      tags: ["hackathon", "ai", "fullstack", "supabase"],
      details: {
        prize: "$25,000 + Supabase credits",
        prize_currency: "USD",
        organizer: "Devpost & Supabase",
        participants: "5,100+",
        difficulty: "All levels",
      },
      published_at: ts(30),
      created_at: ts(30),
    },
    {
      id: "seed-unstop",
      image_url: IMAGES.team,
      type: "hackathon",
      title: "Unstop Campus Innovation Challenge",
      summary:
        "College teams solve a real product brief from sponsors. On-campus + online rounds, job offers for finalists.",
      source: "Unstop",
      url: "https://unstop.com/hackathons",
      source_url: "seed:unstop-campus",
      deadline: daysFromNow(20),
      date: daysFromNow(8),
      location: "Multiple campuses + online",
      tags: ["hackathon", "students", "unstop"],
      details: {
        prize: "₹5,00,000 + internships",
        prize_currency: "INR",
        organizer: "Unstop",
        participants: "8,000+",
        difficulty: "Student teams",
      },
      published_at: ts(50),
      created_at: ts(50),
    },
    {
      id: "seed-hackerearth",
      image_url: IMAGES.ai,
      type: "hackathon",
      title: "HackerEarth GenAI Buildathon",
      summary:
        "48-hour build sprint focused on GenAI tooling. Judged on innovation, polish, and real-world impact.",
      source: "HackerEarth",
      url: "https://www.hackerearth.com/challenges/hackathon/",
      source_url: "seed:hackerearth-genai",
      deadline: daysFromNow(3),
      date: daysFromNow(1),
      location: "Remote",
      tags: ["hackathon", "genai", "hackerearth"],
      details: {
        prize: "$15,000",
        prize_currency: "USD",
        organizer: "HackerEarth",
        participants: "3,200+",
        difficulty: "Intermediate",
      },
      published_at: ts(15),
      created_at: ts(15),
    },
    {
      id: "seed-event-goto",
      image_url: IMAGES.conference,
      type: "event",
      title: "GOTO Tech Conference — Fall 2026",
      summary:
        "Two-day engineering conference: architecture, AI in production, and platform engineering tracks.",
      source: "GOTO",
      url: "https://goto-conf.com",
      source_url: "seed:goto-fall-2026",
      date: daysFromNow(45, 9),
      location: "Copenhagen + Live stream",
      tags: ["event", "conference", "architecture"],
      details: {
        organizer: "GOTO Conferences",
        spots: "Early-bird pricing until day 14",
      },
      published_at: ts(72),
      created_at: ts(72),
    },
    {
      id: "seed-event-meetup",
      image_url: IMAGES.data,
      type: "event",
      title: "Systems Design Meetup: Scaling Postgres",
      summary:
        "Monthly meetup. Two lightning talks on Postgres at scale, then open discussion + pizza.",
      source: "Meetup",
      url: "https://meetup.com",
      source_url: "seed:meetup-postgres",
      date: daysFromNow(6, 18),
      location: "San Francisco, CA",
      tags: ["event", "meetup", "database"],
      details: {
        organizer: "SF Backend Guild",
        spots: "120 seats",
      },
      published_at: ts(40),
      created_at: ts(40),
    },
    {
      id: "seed-event-webinar",
      image_url: IMAGES.code,
      type: "event",
      title: "Webinar: Rust in the Kernel — Lessons Learned",
      summary:
        "Live webinar with a kernel developer on where Rust fits in the Linux kernel and what's next.",
      source: "TLDR",
      url: "https://tldr.tech",
      source_url: "seed:webinar-rust-kernel",
      date: daysFromNow(9, 16),
      location: "Online · Free",
      tags: ["event", "webinar", "rust"],
      details: { organizer: "TLDR Events", spots: "Live Q&A" },
      published_at: ts(60),
      created_at: ts(60),
    },
    ...demoNews,
    ...extra,
  ];
}