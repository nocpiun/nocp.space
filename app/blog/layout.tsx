import type { Metadata } from "next";

import { blogName, blogDescription } from "@nocp/shared";
import { blogOpenGraph } from "@/lib/metadata";

import "katex/dist/katex.min.css";
import "./github-dark.css";
import "./github-light.css";
import "./blog.css";

import BlogBanner from "@/assets/images/blog-banner.jpg";

import { BlogNavWatcher } from "@/components/blog-nav-watcher";

export const metadata: Metadata = {
  openGraph: blogOpenGraph,
  title: blogName,
  description: blogDescription
};

export default function BlogLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <div className="flex flex-col gap-10 overflow-y-auto" data-blog>
      <BlogNavWatcher />
      <div className="relative w-full min-h-80" data-blog-banner>
        <header
          className="absolute top-0 left-0 w-full h-full flex flex-col justify-center items-center gap-4 z-0 *:text-white">
          <h1 className="text-4xl font-semibold font-mono">{blogName}</h1>
          <p className="text-lg">{blogDescription}</p>
        </header>
        {/* Light mode adaptation */}
        {/* <div className="w-full h-full absolute top-0 left-0 -z-10 dark:invisible bg-[rgba(255,255,255,.16)]"/> */}
        {/* Banner */}
        <div
          className="absolute top-0 left-0 w-full h-full bg-cover bg-center -z-20"
          style={{ backgroundImage: `url(${BlogBanner.src})` }}/>
        {/* Blurry edge effect */}
        <div
          className="absolute top-0 left-0 w-full h-full bg-cover bg-center -z-30 blur-2xl"
          style={{ backgroundImage: `url(${BlogBanner.src})` }}/>
      </div>

      {children}
    </div>
  );
}
