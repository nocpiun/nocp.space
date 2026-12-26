import type { Metadata } from "next";
import type { Post } from "@/lib/blog";
import { blogName, siteKeywords, siteName } from "@nocp/shared";

// Resolve the canonical and Open Graph URLs against the current route.
export const siteOpenGraph = {
  type: "website",
  siteName,
  locale: "zh_CN",
  url: "./"
} as const;

export const blogOpenGraph = { ...siteOpenGraph, siteName: blogName };

export function postMetadata({
  title,
  author,
  tags,
  date,
  excerpt
}: Post, fallback: string): Metadata {
  const description = (excerpt || fallback)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim() || `${title} - ${tags.join("、")}`;

  return {
    title: `${blogName} - ${title}`,
    description,
    authors: [{ name: author }],
    keywords: [...siteKeywords, ...tags],
    openGraph: {
      ...blogOpenGraph,
      type: "article",
      title,
      publishedTime: date.toISOString(),
    }
  };
}
