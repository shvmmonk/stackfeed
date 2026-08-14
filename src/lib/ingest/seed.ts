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
  ];
}