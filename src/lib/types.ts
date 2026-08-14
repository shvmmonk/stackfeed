export type ItemType = "hackathon" | "news" | "event";

export type ItemTypeFilter = "all" | ItemType;

export type SortMode = "latest" | "deadline";

export const KNOWN_SOURCES = [
  "Hacker News",
  "GitHub Trending",
  "MLH",
  "Devpost",
  "Unstop",
  "HackerEarth",
  "Meetup",
  "GOTO",
  "TLDR",
] as const;

export interface ItemDetails {
  prize?: string;
  prize_currency?: string;
  participants?: string;
  organizer?: string;
  difficulty?: string;
  spots?: string;
  score?: number;
  comments?: number;
  author?: string;
  language?: string;
  stars?: string;
  today_stars?: string;
  forks?: string;
  topics?: string[];
}

export interface FeedItem {
  id: string;
  type: ItemType;
  title: string;
  summary: string;
  source: string;
  url: string;
  source_url?: string | null;
  date?: string | null;
  deadline?: string | null;
  location?: string | null;
  tags: string[];
  image_url?: string | null;
  details?: ItemDetails | null;
  published_at?: string | null;
  created_at: string;
}

export interface ItemsResult {
  items: FeedItem[];
  nextCursor: string | null;
  total: number;
}

export interface Bookmark {
  id: string;
  user_id: string;
  item_id: string;
  created_at: string;
}
